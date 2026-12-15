<!--
  标题：      index.vue
  功能：      Banner 管理
  说明：      提供 Banner 查询、排序、启停、新增、编辑与删除管理能力
  当前版本：   1.0
  开发信息：   Created by anran 2026-06-12
  修改记录：
  修改人：        anran
    -  2026-06-12：将页面逻辑、弹窗与 mock 数据合并到 index.vue，移除 TS 依赖
  修改人：        周鹤松
    -  2026-07-03：数据产权登记系统筛选卡片筛选项改为自适应，大屏4列，小屏3列
  修改人：        杨一良
    -  2026-07-11：Banner 管理接口联调（列表/新增/编辑/启停/删除）；页面逻辑合并至主文件
    -  2026-08-20：查询区改用 PageQueryForm
    -  2026-09-20：中间操作按钮移入表格卡片
    -  2026-09-23：列表上下移动同步更新 sort 并落库
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <el-card class="table-card" shadow="never" v-loading="loading">
      <div class="table-actions">
        <el-button type="primary" @click="handleAdd">
          <SvgIcon icon-class="plus" class="btn-plus-icon" />
          新建
        </el-button>
      </div>
      <el-table :data="tableList" border row-key="bannerId">
        <el-table-column label="序号" align="center" width="70" fixed="left">
          <template #default="{ $index }">
            <span>{{ $index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" width="100">
          <template #default="{ $index }">
            <div class="sort-btns">
              <el-button link :disabled="sortSaving || $index === 0" @click="moveUp($index)">
                <el-icon><ArrowUp /></el-icon>
              </el-button>
              <el-button link :disabled="sortSaving || $index === tableList.length - 1" @click="moveDown($index)">
                <el-icon><ArrowDown /></el-icon>
              </el-button>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Banner图片" align="center" width="200">
          <template #default="{ row }">
            <el-image
              v-if="getRowImageUrl(row)"
              :src="getRowImageUrl(row)"
              class="banner-thumb"
              fit="cover"
              :preview-src-list="[getRowImageUrl(row)]"
              :preview-teleported="true"
            />
            <div v-else class="image-box">
              <span>{{ row.bannertTitle }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="标题" align="center" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.bannertTitle || '无' }}</template>
        </el-table-column>

        <el-table-column label="跳转链接" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <template v-if="isValidUrl(row.jumpLink)">
              <a :href="row.jumpLink" target="_blank" class="link-url">{{ row.jumpLink }}</a>
            </template>
            <span v-else class="link-text">{{ row.jumpLink || '无' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" align="center" width="110" show-overflow-tooltip>
          <template #default="{ row }">
            <el-switch v-model="row.status" active-value="1" inactive-value="0" @change="handleStatusChange(row)" />
          </template>
        </el-table-column>

        <el-table-column label="操作" align="center" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleOpenEdit(row)">编辑</el-button>
            <el-button link type="primary" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </el-card>

    <BannerFormDialog
      ref="bannerFormDialogRef"
      :visible="dialog.visible"
      :title="dialog.title"
      v-model:form="form"
      @cancel="handleCancel"
      @submit="handleSubmit"
    />
  </div>
</template>

<script setup name="DataPropertyBannerManage" lang="ts">
import { ArrowDown, ArrowUp } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { computed, getCurrentInstance, nextTick, onMounted, reactive, ref } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import {
  addBanner,
  changeBannerStatus,
  deleteBanner,
  listBanner,
  updateBanner,
  type BannerListResult,
  type DataPropertyBannerVo
} from '@/api/dataProperty/banner';
import { resolveOssEchoFile } from '@/api/dataProperty/oss';
import SvgIcon from '@/components/SvgIcon/index.vue';
import { warningConfirm } from '@/utils/warningConfirm';
import BannerFormDialog from './components/BannerFormDialog.vue';

const BANNER_STATUS_OPTIONS = [
  { label: '全部状态', value: '' },
  { label: '启用', value: '1' },
  { label: '停用', value: '0' }
] as const;

const BANNER_DIALOG_TITLES = {
  create: '新增Banner',
  edit: '编辑Banner'
} as const;

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const bannerFormDialogRef = ref<InstanceType<typeof BannerFormDialog>>();
const statusOptions = BANNER_STATUS_OPTIONS;

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'bannerTitle', label: '标题', type: 'input', placeholder: '请输入 Banner 标题' },
  { prop: 'status', label: '状态', type: 'select', placeholder: '请选择状态', options: [...statusOptions] }
]);

/** 列表/回显图片地址：优先 fileJson[0].url */
const getRowImageUrl = (row: DataPropertyBannerVo) => resolveOssEchoFile(row).url;

const queryParams = reactive({
  bannerTitle: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});
const dialog = reactive<{ visible: boolean; title: string; editId?: string | number }>({
  visible: false,
  title: BANNER_DIALOG_TITLES.create,
  editId: undefined
});
const form = reactive({
  bannertTitle: '',
  logoUrl: '',
  ossId: '',
  logoFileName: '',
  jumpLink: '',
  sort: 0,
  status: '1'
});
const tableList = ref<DataPropertyBannerVo[]>([]);
const total = ref(0);
const loading = ref(false);
const sortSaving = ref(false);

/** 重置查询条件 */
const resetQueryParams = () => {
  queryParams.bannerTitle = '';
  queryParams.status = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
};

/** 重置表单 */
const resetForm = () => {
  form.bannertTitle = '';
  form.logoUrl = '';
  form.ossId = '';
  form.logoFileName = '';
  form.jumpLink = '';
  form.sort = 0;
  form.status = '1';
};

/** 查询 Banner 列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listBanner({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      bannerTitle: queryParams.bannerTitle.trim() || undefined,
      status: queryParams.status || undefined
    })) as unknown as BannerListResult;
    tableList.value = (res.rows ?? []).map((row) => ({ ...row, status: String(row.status ?? '0') }));
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
};

/** 分页变更 */
const changePage = () => {
  getList();
};

/** 点击查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 重置查询并刷新列表 */
const handleReset = () => {
  resetQueryParams();
  getList();
};

/** 打开新增弹窗 */
const handleAdd = async () => {
  resetForm();
  dialog.title = BANNER_DIALOG_TITLES.create;
  dialog.editId = undefined;
  dialog.visible = true;
  await nextTick();
  bannerFormDialogRef.value?.clearFormValidate();
};

/** 打开编辑弹窗 */
const handleOpenEdit = async (row: DataPropertyBannerVo) => {
  resetForm();
  dialog.title = BANNER_DIALOG_TITLES.edit;
  dialog.editId = row.bannerId;
  form.bannertTitle = row.bannertTitle ?? '';
  const echo = resolveOssEchoFile(row);
  form.logoUrl = echo.url;
  form.ossId = echo.ossId;
  form.logoFileName = echo.name || '';
  form.jumpLink = row.jumpLink ?? '';
  form.sort = Number(row.sort ?? 0);
  form.status = String(row.status ?? '1');
  dialog.visible = true;
  await nextTick();
  bannerFormDialogRef.value?.clearFormValidate();
};

/** 关闭弹窗 */
const handleCancel = async () => {
  dialog.visible = false;
  dialog.editId = undefined;
  resetForm();
  await nextTick();
  bannerFormDialogRef.value?.clearFormValidate();
};

/** 交换两项 sort 并调用更新接口落库 */
const persistBannerOrder = async (index: number, targetIndex: number) => {
  const current = tableList.value[index];
  const target = tableList.value[targetIndex];
  if (!current?.bannerId || !target?.bannerId || sortSaving.value) return;

  const currentSort = Number(current.sort ?? index);
  const targetSort = Number(target.sort ?? targetIndex);
  const pageOffset = (queryParams.pageNum - 1) * queryParams.pageSize;
  const nextCurrentSort = currentSort === targetSort ? pageOffset + targetIndex + 1 : targetSort;
  const nextTargetSort = currentSort === targetSort ? pageOffset + index + 1 : currentSort;
  const snapshot = tableList.value.slice();

  sortSaving.value = true;
  [tableList.value[index], tableList.value[targetIndex]] = [target, current];
  current.sort = nextCurrentSort;
  target.sort = nextTargetSort;
  try {
    await Promise.all([
      updateBanner({
        bannerId: current.bannerId,
        bannertTitle: current.bannertTitle || '',
        ossId: resolveOssEchoFile(current).ossId,
        jumpLink: current.jumpLink || '',
        sort: nextCurrentSort,
        status: String(current.status ?? '1')
      }),
      updateBanner({
        bannerId: target.bannerId,
        bannertTitle: target.bannertTitle || '',
        ossId: resolveOssEchoFile(target).ossId,
        jumpLink: target.jumpLink || '',
        sort: nextTargetSort,
        status: String(target.status ?? '1')
      })
    ]);
  } catch {
    tableList.value = snapshot;
    current.sort = currentSort;
    target.sort = targetSort;
    ElMessage.error('排序保存失败');
  } finally {
    sortSaving.value = false;
  }
};

/** 上移排序 */
const moveUp = (index: number) => {
  if (index === 0) return;
  persistBannerOrder(index, index - 1);
};

/** 下移排序 */
const moveDown = (index: number) => {
  if (index >= tableList.value.length - 1) return;
  persistBannerOrder(index, index + 1);
};

/** 启停状态切换 */
const handleStatusChange = async (row: DataPropertyBannerVo) => {
  const nextStatus = String(row.status ?? '');
  const prevStatus = nextStatus === '1' ? '0' : '1';
  try {
    await changeBannerStatus({
      bannerId: row.bannerId as string | number,
      status: nextStatus
    });
    proxy?.$modal?.msgSuccess(`已${nextStatus === '1' ? '启用' : '停用'}Banner：${row.bannertTitle}`);
  } catch {
    row.status = prevStatus;
  }
};

/** 删除 Banner */
const handleDelete = (row: DataPropertyBannerVo) => {
  warningConfirm({
    message: '删除后无法恢复，请谨慎操作。',
    title: '确认要删除该Banner吗?',
    confirmButtonText: '确认',
    cancelButtonText: '取消'
  })
    .then(async () => {
      await deleteBanner(row.bannerId as string | number);
      proxy?.$modal?.msgSuccess(`已删除Banner：${row.bannertTitle}`);
      getList();
    })
    .catch(() => undefined);
};

/** 提交新增/编辑 */
const handleSubmit = async () => {
  const valid = await bannerFormDialogRef.value?.validateForm();
  if (!valid) return;

  const payload = {
    bannertTitle: form.bannertTitle,
    ossId: form.ossId,
    jumpLink: form.jumpLink,
    sort: form.sort,
    status: form.status
  };

  if (dialog.editId != null && dialog.editId !== '') {
    await updateBanner({ ...payload, bannerId: dialog.editId });
  } else {
    await addBanner(payload);
  }

  proxy?.$modal?.msgSuccess(`${dialog.editId != null && dialog.editId !== '' ? '已更新' : '已新增'}Banner：${form.bannertTitle}`);
  await handleCancel();
  getList();
};

/** 校验是否为 http(s) 链接 */
const isValidUrl = (str: string) => {
  if (!str) return false;
  return /^https?:\/\//i.test(str);
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
.sort-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.image-box {
  width: 72px;
  height: 28px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  font-size: 12px;
  border-radius: 2px;
}

.image-preview {
  width: 72px;
  height: 28px;
  object-fit: cover;
  border-radius: 2px;
}

.link-text {
  color: #909399;
}

.btn-plus-icon {
  width: 16px;
  height: 16px;
  margin-right: 4px;
  vertical-align: -3px;
}

.sort-btns {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  line-height: 1;
}

.image-box {
  width: 72px;
  height: 28px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  font-size: 12px;
  border-radius: 2px;
  background: #d9d9d9;
}

.banner-thumb {
  width: 160px;
  height: 90px;
  border-radius: 4px;
  cursor: pointer;

  :deep(.el-image__inner) {
    border-radius: 4px;
  }
}

.link-text {
  color: #909399;
}

.link-url {
  color: #177fff;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

:deep(.custom-confirm-box) {
  .el-message-box__header {
    padding: 24px 24px 0;
  }

  .el-message-box__title {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 18px;
    font-weight: 600;
    color: #303133;

    &::before {
      content: '';
      display: inline-block;
      width: 22px;
      height: 22px;
      background-color: #e6a23c;
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1024 1024'%3E%3Cpath fill='currentColor' d='M512 64a448 448 0 1 1 0 896 448 448 0 0 1 0-896zm0 192a58.432 58.432 0 0 0-58.24 63.744l23.36 256.384a35.072 35.072 0 0 0 69.76 0l23.296-256.384A58.432 58.432 0 0 0 512 256zm0 512a51.2 51.2 0 1 0 0-102.4 51.2 51.2 0 0 0 0 102.4z'/%3E%3C/svg%3E");
      mask-size: contain;
      mask-repeat: no-repeat;
      mask-position: center;
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1024 1024'%3E%3Cpath fill='currentColor' d='M512 64a448 448 0 1 1 0 896 448 448 0 0 1 0-896zm0 192a58.432 58.432 0 0 0-58.24 63.744l23.36 256.384a35.072 35.072 0 0 0 69.76 0l23.296-256.384A58.432 58.432 0 0 0 512 256zm0 512a51.2 51.2 0 1 0 0-102.4 51.2 51.2 0 0 0 0 102.4z'/%3E%3C/svg%3E");
      -webkit-mask-size: contain;
      -webkit-mask-repeat: no-repeat;
      -webkit-mask-position: center;
    }
  }

  .el-message-box__status {
    display: none;
  }

  .el-message-box__content {
    padding: 12px 24px 24px;
  }

  .el-message-box__message {
    p {
      font-size: 15px;
      color: #606266;
      line-height: 1.6;
    }
  }

  .el-message-box__btns {
    padding: 0 24px 24px;
    text-align: right;

    .el-button {
      min-width: 88px;
      height: 36px;
    }

    .el-button--primary {
      background-color: #2973ff;
      border-color: #2973ff;
    }
  }
}
</style>
