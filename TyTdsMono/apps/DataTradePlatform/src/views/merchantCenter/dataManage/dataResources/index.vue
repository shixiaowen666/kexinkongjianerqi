<!--
  标题：         index.vue
  功能：         卖方数据管理 - 数据资源列表
  说明：          数据资源分页查询、筛选，支持新增、编辑、详情、批量登记、导出、登记撤销、删除，操作后刷新列表
  当前版本：     1.1
  创建人：       yaolei
  创建信息：     Created on 2026-12-02
  修改记录：
  -  2026-12-11：工具栏按钮间距与数据产品列表对齐
  修改人：       沈鑫
    -  2026-12-16：新增导出功能（POST /data-resource/manage/export），入参复用分页列表查询参数，按当前条件导出 Excel
-->
<template>
  <DataResourceCancelDialog ref="cancelDialogRef" @success="getListData" />
  <DataResourceBatchRegisterDialog ref="batchRegisterDialogRef" @success="getListData" />
  <DataResourceDetail v-if="detailDraftId != null" :draft-id="detailDraftId" @back="closeDetail" />
  <DataResourceForm v-else-if="formVisible" :resource-id="editingId" :draft-id="editingDraftId" @back="closeForm" @success="handleFormSuccess" />

  <div v-else class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      row-key="id"
      table-class="data-table"
      @pagination="changePage"
    >
      <template #toolbar>
        <div class="table-toolbar-row">
          <div class="table-toolbar-actions">
            <el-button type="primary" @click="openAddForm">数据资源登记</el-button>
            <el-button type="primary" @click="handleBatchRegister">批量登记</el-button>
            <el-button type="primary" :loading="exporting" @click="handleExport">导出</el-button>
          </div>
        </div>
      </template>

      <template #column-industry="{ row }">
        {{ getIndustryLabel(row.industry) }}
      </template>
      <template #column-dataSource="{ row }">
        {{ getDictLabel(row.dataSource, data_resource_data_source) || EMPTY_PLACEHOLDER }}
      </template>
      <template #column-dataType="{ row }">
        {{ getDictLabel(row.dataType, structured_data_type) || EMPTY_PLACEHOLDER }}
      </template>
      <template #actions="{ row }">
        <el-button v-if="row.canSubmit" type="primary" link @click="handleSubmit(row as SellerDataResourceRow)">登记</el-button>
        <el-button v-if="row.canEdit" type="primary" link @click="openEditForm(row as SellerDataResourceRow)">修改</el-button>
        <el-button v-if="row.canRegisterUpdate" type="primary" link @click="openRegisterUpdate(row as SellerDataResourceRow)">登记更新</el-button>
        <el-button v-if="row.canRegisterCancel" type="danger" link @click="openCancelDialog(row as SellerDataResourceRow)">登记撤销</el-button>
        <el-button v-if="row.canDelete" type="danger" link @click="handleDelete(row as SellerDataResourceRow)">删除</el-button>
        <el-button type="primary" link @click="openDetail(row as SellerDataResourceRow)">详情</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script setup lang="ts" name="MerchantDataResources">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { getDictLabel } from '@/utils/dict';
import { listIndustryCategory } from '@/api/industryCategory';
import {
  deleteSellerDataResource,
  exportSellerDataResource,
  getSellerDataResourcePage,
  submitSellerDataResource
} from '@/api/dataManagement/dataResources';
import type { SellerDataResourceRow } from '@/api/dataManagement/dataResources/types';
import { saveAs } from 'file-saver';
import { blobValidate } from '@/utils/ruoyi';
import { errorCode } from '@/utils/errorCode';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import DataResourceForm from './components/dataResourceForm.vue';
import DataResourceDetail from './components/dataResourceDetail.vue';
import DataResourceCancelDialog from './components/dataResourceCancelDialog.vue';
import DataResourceBatchRegisterDialog from './components/dataResourceBatchRegisterDialog.vue';

const formVisible = ref(false);
/** 正式资源 id，登记更新时传入 */
const editingId = ref<number | undefined>();
/** 草稿 id，更新草稿暂存时传入 */
const editingDraftId = ref<number | undefined>();
const detailDraftId = ref<number | undefined>();
/** 登记撤销弹窗实例 */
const cancelDialogRef = ref();
/** 批量登记弹窗实例 */
const batchRegisterDialogRef = ref();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { structured_data_type, data_resource_data_source } = toRefs<any>(proxy?.useDict('structured_data_type', 'data_resource_data_source'));

const EMPTY_PLACEHOLDER = '无';

const industryOptions = ref<IndustryCategoryOption[]>([]);

const emptyCellText = (value: unknown) => (value == null || value === '' ? EMPTY_PLACEHOLDER : String(value));

const tableColumns: PageTableColumn[] = [
  { prop: 'resourceName', label: '数据资源名称', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'industry', label: '行业分类', minWidth: 160, showOverflowTooltip: true, slot: 'column-industry' },
  { prop: 'resourceFormat', label: '资源格式', minWidth: 100, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'resourceAbstract', label: '资源概要', minWidth: 120, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'dataSource', label: '资源来源', minWidth: 100, showOverflowTooltip: true, slot: 'column-dataSource' },
  { prop: 'dataType', label: '数据类型', minWidth: 160, showOverflowTooltip: true, slot: 'column-dataType' },
  { prop: 'approvalStatusName', label: '审批状态', minWidth: 100, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'applyTime', label: '申请时间', minWidth: 170, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { label: '操作', width: 280, align: 'center', fixed: 'right', slot: 'actions' }
];

interface DataResourceQueryForm {
  resourceName: string;
  dataType: string;
  pageNum: number;
  pageSize: number;
}

const initQuery = (): DataResourceQueryForm => ({
  resourceName: '',
  dataType: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<DataResourceQueryForm>(initQuery());
const tableList = ref<SellerDataResourceRow[]>([]);
const total = ref(0);
const loading = ref(false);
/** 导出中标记：防止重复点击导出按钮 */
const exporting = ref(false);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'resourceName', label: '数据资源名称', type: 'input', placeholder: '请输入数据资源名称' },
  {
    prop: 'dataType',
    label: '数据类型',
    type: 'select',
    options: structured_data_type.value,
    placeholder: '请选择数据类型',
    componentProps: { filterable: true }
  }
]);

const getIndustryLabel = (value?: string | number) => {
  if (value === undefined || value === null || value === '') {
    return EMPTY_PLACEHOLDER;
  }
  const matched = industryOptions.value.find((item) => String(item.value) === String(value));
  return matched?.label || String(value);
};

const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  getListData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  handleSearch();
};

const changePage = () => {
  getListData();
};

const getListData = async () => {
  loading.value = true;
  try {
    const res: any = await getSellerDataResourcePage({ ...queryParams });
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

const openForm = (row?: SellerDataResourceRow, registerUpdate?: boolean) => {
  if (registerUpdate && row) {
    editingId.value = row.id;
    editingDraftId.value = undefined;
  } else if (row) {
    editingDraftId.value = row.recordType === 'DRAFT' ? row.id : undefined;
    editingId.value = row.recordType === 'DRAFT' ? undefined : row.id;
  } else {
    editingId.value = undefined;
    editingDraftId.value = undefined;
  }
  formVisible.value = true;
};

const openAddForm = () => openForm();
const openEditForm = (row: SellerDataResourceRow) => openForm(row);
const openRegisterUpdate = (row: SellerDataResourceRow) => openForm(row, true);

const confirmAction = async (message: string, task: () => Promise<void>) => {
  try {
    await proxy?.$modal.confirm(message);
  } catch {
    return;
  }
  try {
    await task();
  } catch {
    // 失败由全局拦截器提示
  }
};

/** 列表「登记」：草稿直接提交 */
const handleSubmit = (row: SellerDataResourceRow) =>
  confirmAction('确认提交该数据产品登记申请吗？', async () => {
    await submitSellerDataResource({ draftId: row.id });
    ElMessage.success('提交成功');
    await getListData();
  });

const closeForm = () => {
  formVisible.value = false;
  editingId.value = undefined;
  editingDraftId.value = undefined;
};

const handleFormSuccess = () => {
  closeForm();
  getListData();
};

/** 打开批量登记弹窗：下载模板 + 上传 xlsx 导入 */
const handleBatchRegister = () => {
  batchRegisterDialogRef.value?.open();
};

/**
 * 按当前查询条件导出数据资源登记列表
 * 入参直接复用 queryParams（与分页列表一致）；接口返回 blob，失败时解析 blob 中的错误信息
 */
const handleExport = async () => {
  if (exporting.value) return;
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }

  exporting.value = true;
  try {
    const blob = await exportSellerDataResource({ ...queryParams });
    if (blobValidate(blob)) {
      saveAs(blob as Blob, `数据资源登记列表_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }

    // 某些失败场景接口仍返回 blob，需自行转成 JSON 再提取错误信息。
    const responseText = await (blob as Blob).text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch (error) {
    console.error('数据资源登记列表导出失败：', error);
  } finally {
    exporting.value = false;
  }
};

const openDetail = (row: SellerDataResourceRow) => {
  detailDraftId.value = row.id;
};

const closeDetail = () => {
  detailDraftId.value = undefined;
};

/** 打开登记撤销弹窗 */
const openCancelDialog = (row: SellerDataResourceRow) => {
  cancelDialogRef.value?.open({ draftId: row.id });
};

const handleDelete = (row: SellerDataResourceRow) =>
  confirmAction('是否确认删除？', async () => {
    await deleteSellerDataResource({ draftId: row.id });
    ElMessage.success('删除成功');
    await getListData();
  });

onMounted(() => {
  loadIndustryOptions();
  getListData();
});
</script>

<style scoped lang="scss">
.table-toolbar-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 16px;
}

.table-toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}
</style>
