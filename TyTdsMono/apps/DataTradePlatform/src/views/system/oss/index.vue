<!--
  标题：         index.vue
  功能：         对象存储文件列表页
  说明：         包含文件查询、上传文件/图片、预览开关、配置管理入口与分页列表
  当前版本：     1.3
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、表格卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
  -  2026-11-21：弹窗按钮顺序调整为取消在前、确定在后，去除按钮文字中间空格
  修改人：        yaolei
    - 2026-12-17：写操作仅 superadmin 可见，其余角色仅查询
    - 2026-12-17：查询区改用 PageQueryForm，列表改用 PageDataTable；去掉表头自定义排序与 right-toolbar
-->
<template>
  <div class="list-page">
    <PageQueryForm
      v-show="showSearch"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="70px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <PageDataTable
      :data="ossList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="ossId"
      toolbar-inside
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
      @selection-change="handleSelectionChange"
    >
      <template v-if="isSuperAdmin" #toolbar>
        <el-row :gutter="10">
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:oss:upload']" type="primary" icon="Upload" @click="handleFile">上传文件</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:oss:upload']" type="primary" icon="Upload" @click="handleImage">上传图片</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:oss:edit']" type="primary" @click="handlePreviewListResource(!previewListResource)">
              预览开关 : {{ previewListResource ? '禁用' : '启用' }}
            </el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:ossConfig:list']" type="primary" icon="Operation" @click="handleOssConfig">配置管理</el-button>
          </el-col>
        </el-row>
      </template>

      <template #url="{ row }">
        <ImagePreview
          v-if="previewListResource && checkFileSuffix(String(row.fileSuffix || ''))"
          class="oss-file-thumb"
          :width="36"
          :height="36"
          :src="String(row.url || '')"
          :preview-src-list="[String(row.url || '')]"
        />
        <span v-else class="oss-url-text" :title="String(row.url || '无')">{{ row.url || '无' }}</span>
      </template>
      <template #createTime="{ row }">
        <span>{{ proxy.parseTime(row.createTime, '{y}-{m}-{d}') || '无' }}</span>
      </template>
      <template v-if="isSuperAdmin" #actions="{ row }">
        <el-button v-hasPermi="['system:oss:download']" link type="primary" @click="handleDownload(row as OssVO)">下载</el-button>
      </template>
    </PageDataTable>
    <!-- 添加或修改OSS对象存储对话框 -->
    <el-dialog class="system-mgmt-dialog" v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="ossFormRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="文件名">
          <fileUpload v-if="type === 0" v-model="form.file" />
          <imageUpload v-if="type === 1" v-model="form.file" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="cancel">取消</el-button>
          <el-button :loading="buttonLoading" type="primary" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Oss" lang="ts">
import { listOss, delOss } from '@/api/system/oss';
import ImagePreview from '@/components/ImagePreview/index.vue';
import { OssForm, OssQuery, OssVO } from '@/api/system/oss/types';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';
import { checkRole } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';

const userStore = useUserStore();
const isSuperAdmin = computed(() => {
  void userStore.roles;
  return checkRole(['superadmin']);
});

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const ossList = ref<Record<string, unknown>[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);
const type = ref(0);
const previewListResource = ref(true);

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

// 默认排序
const defaultSort = ref({ prop: 'createTime', order: 'ascending' });

const ossFormRef = ref<ElFormInstance>();

const initFormData = {
  file: undefined
};
type OssQueryEx = OssQuery & { dateRangeCreateTime?: [string, string] };

const data = reactive<PageData<OssForm, OssQueryEx>>({
  form: { ...initFormData },
  // 查询参数
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    fileName: '',
    originalName: '',
    fileSuffix: '',
    createTime: '',
    service: '',
    dateRangeCreateTime: undefined,
    orderByColumn: defaultSort.value.prop,
    isAsc: defaultSort.value.order
  },
  rules: {
    file: [{ required: true, message: '文件不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'fileName', label: '文件名', type: 'input', placeholder: '请输入文件名' },
  { prop: 'originalName', label: '原名', type: 'input', placeholder: '请输入原名' },
  { prop: 'fileSuffix', label: '文件后缀', type: 'input', placeholder: '请输入文件后缀' },
  {
    prop: 'dateRangeCreateTime',
    label: '创建时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    componentProps: {
      defaultTime: [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]
    }
  },
  { prop: 'service', label: '服务商', type: 'input', placeholder: '请输入服务商' }
]);

const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

const tableColumns = computed<PageTableColumn[]>(() => {
  const cols: PageTableColumn[] = [
    { prop: 'fileName', label: '文件名', minWidth: 200, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'originalName', label: '原名', minWidth: 180, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'fileSuffix', label: '文件后缀', width: 96, align: 'center', formatter: emptyPlaceholder },
    { prop: 'url', label: '文件展示', width: 200, align: 'left', showOverflowTooltip: true, slot: 'url' },
    { prop: 'createTime', label: '创建时间', width: 120, align: 'left', slot: 'createTime' },
    { prop: 'createByName', label: '上传人', width: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'service', label: '服务商', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder }
  ];
  if (isSuperAdmin.value) {
    cols.unshift({ type: 'selection', label: 'selection', width: 48, align: 'center', fixed: 'left' });
    cols.push({ label: '操作', width: 100, fixed: 'right', align: 'left', slot: 'actions' });
  }
  return cols;
});

/** 查询OSS对象存储列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await proxy?.getConfigKey('sys.oss.previewListResource');
    previewListResource.value = res?.data === undefined ? true : res.data === 'true';
    const { dateRangeCreateTime, ...temp } = queryParams.value;
    const response = await listOss(proxy?.addDateRange(temp, dateRangeCreateTime, 'CreateTime'));
    ossList.value = (response?.rows || []) as unknown as Record<string, unknown>[];
    total.value = response?.total || 0;
  } finally {
    loading.value = false;
  }
};
function checkFileSuffix(fileSuffix: string | string[]) {
  const arr = ['.png', '.jpg', '.jpeg'];
  const suffixArray = Array.isArray(fileSuffix) ? fileSuffix : [fileSuffix];
  return suffixArray.some((suffix) => arr.includes(suffix.toLowerCase()));
}
/** 取消按钮 */
function cancel() {
  dialog.visible = false;
  reset();
}
/** 表单重置 */
function reset() {
  form.value = { ...initFormData };
  ossFormRef.value?.resetFields();
}
/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1;
  getList();
}
/** 重置按钮操作 */
function resetQuery() {
  queryParams.value.fileName = '';
  queryParams.value.originalName = '';
  queryParams.value.fileSuffix = '';
  queryParams.value.service = '';
  queryParams.value.dateRangeCreateTime = undefined;
  queryParams.value.orderByColumn = defaultSort.value.prop;
  queryParams.value.isAsc = defaultSort.value.order;
  handleQuery();
}
/** 选择条数  */
function handleSelectionChange(selection: Record<string, unknown>[]) {
  const rows = selection as unknown as OssVO[];
  ids.value = rows.map((item) => item.ossId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
}
/** 任务日志列表查询 */
const handleOssConfig = () => {
  router.push('/system/oss-config/index');
};
/** 文件按钮操作 */
const handleFile = () => {
  reset();
  type.value = 0;
  dialog.visible = true;
  dialog.title = '上传文件';
};
/** 图片按钮操作 */
const handleImage = () => {
  reset();
  type.value = 1;
  dialog.visible = true;
  dialog.title = '上传图片';
};
/** 提交按钮 */
const submitForm = () => {
  dialog.visible = false;
  getList();
};
/** 下载按钮操作 */
const handleDownload = (row: OssVO) => {
  proxy?.$download.oss(row.ossId);
};
/** 预览开关按钮  */
const handlePreviewListResource = async (preview: boolean) => {
  const text = preview ? '启用' : '停用';
  try {
    await proxy?.$modal.confirm('确认要"' + text + '""预览列表图片"配置吗?');
    await proxy?.updateConfigByKey('sys.oss.previewListResource', preview);
    await getList();
    proxy?.$modal.msgSuccess(text + '成功');
  } catch {
    return;
  }
};
/** 删除按钮操作 */
const handleDelete = async (row?: OssVO) => {
  const ossIds = row?.ossId || ids.value;
  await proxy?.$modal.confirm('是否确认删除OSS对象存储编号为"' + ossIds + '"的数据项?');
  loading.value = true;
  await delOss(ossIds).finally(() => (loading.value = false));
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.oss-url-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.oss-file-thumb.el-image) {
  display: block;
  border-radius: 4px;
  box-shadow: none;

  .el-image__inner:hover {
    transform: none;
  }
}
</style>

<style lang="scss">
/* system-mgmt-dialog：本页弹窗样式（append-to-body，仅本 class） */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog {
  margin: 0 auto !important;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  padding: 0;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__header {
  min-height: 50px;
  height: auto;
  box-sizing: border-box;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  margin: 0;
  background-color: #fafafa;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: #000;
  line-height: 22px;
  display: inline-flex;
  align-items: center;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__title::before {
  content: '';
  display: inline-block;
  width: 2px;
  height: 16px;
  margin-right: 10px;
  background: #177fff;
  border-radius: 2px;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn {
  position: static;
  width: 24px;
  height: 24px;
  margin: 0;
  top: auto;
  right: auto;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn .el-dialog__close {
  font-size: 18px;
  color: #909399;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn .el-dialog__close:hover {
  color: #177fff;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__body {
  padding: 16px 24px;
  max-height: calc(90vh - 120px);
  overflow-y: auto;
  overflow-x: hidden;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__footer {
  padding: 12px 24px 20px;
  border-top: none;
  display: flex;
  justify-content: center;
  align-items: center;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .dialog-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  width: 100%;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .dialog-footer .el-button {
  margin-left: 0 !important;
  height: 32px;
  min-height: 32px;
  padding: 0 16px;
  border-radius: 4px;
}

/* 双列 el-col 内表单项常为 last-child，需覆盖全局 dialog 内 last-child 清零；单包 el-row 时不可再对整行清零 */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item {
  margin-bottom: 20px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item:last-child {
  margin-bottom: 20px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-row {
  margin-left: -10px !important;
  margin-right: -10px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-col {
  padding-left: 10px !important;
  padding-right: 10px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item__label {
  color: #606266;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-input__wrapper,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-textarea__inner,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-select__wrapper {
  background-color: #f7f8fa;
  box-shadow: 0 0 0 1px #e4e7ed inset;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-input__wrapper.is-focus,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-select__wrapper.is-focused {
  box-shadow: 0 0 0 1px #177fff inset;
}
</style>

