<!--
  标题：      index.vue
  功能：      帮助中心
  说明：      提供文档查询、排序、启停、新增、编辑与删除管理能力
  当前版本：   1.0
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：参考合作伙伴管理模块完成帮助中心列表与 API 接入结构
  修改人：        周鹤松
    -  2026-07-03：数据产权登记系统筛选卡片筛选项改为自适应，大屏4列，小屏3列
  修改人：        杨一良
    -  2026-07-21：帮助中心接口联调（列表/新增/编辑/启停/删除）；页面逻辑合并至主文件
    -  2026-08-04：文档上传表单改为 DragFileUpload（ossId / fileName / fileUrl）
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
      <el-table :data="tableList" border row-key="centerId" class="help-center-table">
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
        <el-table-column label="文档标题" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">{{ row.centerTitle || '无' }}</template>
        </el-table-column>
        <el-table-column label="文件" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ getRowFileName(row) || '无' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="110">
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

    <HelpCenterFormDialog
      ref="helpCenterFormDialogRef"
      :visible="dialog.visible"
      :title="dialog.title"
      v-model:form="form"
      @cancel="handleCancel"
      @submit="handleSubmit"
    />
  </div>
</template>

<script setup lang="ts" name="DataPropertyHelpCenter">
import { ArrowDown, ArrowUp } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { computed, getCurrentInstance, nextTick, onMounted, reactive, ref } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import {
  addHelpCenterDoc,
  changeHelpCenterStatus,
  deleteHelpCenterDoc,
  listHelpCenter,
  updateHelpCenterDoc,
  type DataPropertyHelpCenterVo,
  type HelpCenterListResult
} from '@/api/dataProperty/helpCenter';
import { resolveOssEchoFile } from '@/api/dataProperty/oss';
import SvgIcon from '@/components/SvgIcon/index.vue';
import HelpCenterFormDialog from './components/HelpCenterFormDialog.vue';
import { HELP_CENTER_DIALOG_TITLES, HELP_CENTER_STATUS_OPTIONS } from './constants';

/** 帮助中心表单模型 */
interface HelpCenterFormModel {
  centerTitle: string;
  ossId: string;
  fileName: string;
  fileUrl: string;
  sort: number;
  status: string;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const helpCenterFormDialogRef = ref<InstanceType<typeof HelpCenterFormDialog>>();
const statusOptions = HELP_CENTER_STATUS_OPTIONS;

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'centerTitle', label: '文档标题', type: 'input', placeholder: '请输入文档标题' },
  { prop: 'status', label: '状态', type: 'select', placeholder: '全部状态', options: [...statusOptions] }
]);

const queryParams = reactive({
  centerTitle: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});
const dialog = reactive<{ visible: boolean; title: string; editId?: string | number }>({
  visible: false,
  title: HELP_CENTER_DIALOG_TITLES.create,
  editId: undefined
});
const form = reactive<HelpCenterFormModel>({
  centerTitle: '',
  ossId: '',
  fileName: '',
  fileUrl: '',
  sort: 0,
  status: '1'
});
const tableList = ref<DataPropertyHelpCenterVo[]>([]);
const total = ref(0);
const loading = ref(false);
const sortSaving = ref(false);

/** 重置查询条件 */
const resetQueryParams = () => {
  queryParams.centerTitle = '';
  queryParams.status = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
};

/** 重置表单 */
const resetForm = () => {
  form.centerTitle = '';
  form.ossId = '';
  form.fileName = '';
  form.fileUrl = '';
  form.sort = 0;
  form.status = '1';
};

/** 从 fileJson 取首个文件展示名 */
const getRowFileName = (row: DataPropertyHelpCenterVo) => resolveOssEchoFile(row).name;

/** 查询帮助中心列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listHelpCenter({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      centerTitle: queryParams.centerTitle.trim() || undefined,
      status: queryParams.status || undefined
    })) as unknown as HelpCenterListResult;
    tableList.value = (res.rows ?? []).map((row) => ({ ...row, status: String(row.status ?? '0') }));
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
};

/** 分页变更 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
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
  dialog.title = HELP_CENTER_DIALOG_TITLES.create;
  dialog.editId = undefined;
  dialog.visible = true;
  await nextTick();
  helpCenterFormDialogRef.value?.clearFormValidate();
};

/** 打开编辑弹窗 */
const handleOpenEdit = async (row: DataPropertyHelpCenterVo) => {
  resetForm();
  dialog.title = HELP_CENTER_DIALOG_TITLES.edit;
  dialog.editId = row.centerId;
  form.centerTitle = row.centerTitle ?? '';

  const echo = resolveOssEchoFile(row);
  form.ossId = echo.ossId;
  form.fileName = echo.name || '';
  form.fileUrl = echo.url || '';

  form.sort = Number(row.sort ?? 0);
  form.status = String(row.status ?? '1');
  dialog.visible = true;
  await nextTick();
  helpCenterFormDialogRef.value?.clearFormValidate();
};

/** 关闭弹窗 */
const handleCancel = async () => {
  dialog.visible = false;
  dialog.editId = undefined;
  resetForm();
  await nextTick();
  helpCenterFormDialogRef.value?.clearFormValidate();
};

/** 交换两项 sort 并调用更新接口落库 */
const persistHelpCenterOrder = async (index: number, targetIndex: number) => {
  const current = tableList.value[index];
  const target = tableList.value[targetIndex];
  if (!current?.centerId || !target?.centerId || sortSaving.value) return;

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
      updateHelpCenterDoc({
        centerId: current.centerId,
        centerTitle: current.centerTitle || '',
        ossId: resolveOssEchoFile(current).ossId,
        sort: nextCurrentSort,
        status: String(current.status ?? '1')
      }),
      updateHelpCenterDoc({
        centerId: target.centerId,
        centerTitle: target.centerTitle || '',
        ossId: resolveOssEchoFile(target).ossId,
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
  persistHelpCenterOrder(index, index - 1);
};

/** 下移排序 */
const moveDown = (index: number) => {
  if (index >= tableList.value.length - 1) return;
  persistHelpCenterOrder(index, index + 1);
};

/** 启停状态切换 */
const handleStatusChange = async (row: DataPropertyHelpCenterVo) => {
  const nextStatus = String(row.status ?? '');
  const prevStatus = nextStatus === '1' ? '0' : '1';
  try {
    await changeHelpCenterStatus({
      centerId: row.centerId as string | number,
      status: nextStatus
    });
    proxy?.$modal?.msgSuccess(`已${nextStatus === '1' ? '启用' : '禁用'}文档：${row.centerTitle}`);
  } catch {
    row.status = prevStatus;
  }
};

/** 删除文档 */
const handleDelete = (row: DataPropertyHelpCenterVo) => {
  ElMessageBox.confirm('确认要删除该文档吗？', '提示', {
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  })
    .then(async () => {
      await deleteHelpCenterDoc(row.centerId as string | number);
      proxy?.$modal?.msgSuccess('删除成功');
      getList();
    })
    .catch(() => undefined);
};

/** 提交新增/编辑 */
const handleSubmit = async () => {
  const isValid = await helpCenterFormDialogRef.value?.validateForm();
  if (!isValid) return;

  const payload = {
    centerTitle: form.centerTitle,
    ossId: form.ossId || '',
    sort: form.sort,
    status: form.status
  };

  if (dialog.editId != null && dialog.editId !== '') {
    await updateHelpCenterDoc({ ...payload, centerId: dialog.editId });
  } else {
    await addHelpCenterDoc(payload);
  }

  proxy?.$modal?.msgSuccess(`${dialog.editId != null && dialog.editId !== '' ? '已更新' : '已新增'}文档：${form.centerTitle}`);
  await handleCancel();
  getList();
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
.sort-btns {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  line-height: 1;
}

.btn-plus-icon {
  width: 16px;
  height: 16px;
  margin-right: 4px;
  vertical-align: -3px;
}
</style>
