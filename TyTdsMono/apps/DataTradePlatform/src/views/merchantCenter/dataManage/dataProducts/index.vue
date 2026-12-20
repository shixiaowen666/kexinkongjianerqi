<!--
  标题：         index.vue
  功能：         卖方数据管理 - 数据产品列表
  说明：         列表 + 数据产品登记/批量登记/导出 + 操作列
  当前版本：     1.2
  创建人：       yaolei
  创建信息：     Created on 2026-12-04
  修改记录：
  -  2026-12-11：列表移除「产品状态」，保留「审批状态」
  修改人：       沈鑫
    -  2026-12-16：新增导出功能（POST /data-product/manage/export），入参复用分页列表查询参数，按当前条件导出 Excel

-->
<template>
  <DataProductCancelDialog ref="cancelDialogRef" @success="getListData" />
  <DataProductBatchRegisterDialog ref="batchRegisterDialogRef" @success="getListData" />
  <DataProductDetail v-if="detailDraftId != null" :draft-id="detailDraftId" @back="closeDetail" />
  <DataProductForm v-else-if="formVisible" :product-id="editingProductId" :draft-id="editingDraftId" @back="closeForm" @success="handleFormSuccess" />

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
            <el-button type="primary" @click="openAddForm">数据产品登记</el-button>
            <el-button type="primary" @click="handleBatchRegister">批量登记</el-button>
            <el-button type="primary" :loading="exporting" @click="handleExport">导出</el-button>
          </div>
        </div>
      </template>

      <template #column-productName="{ row }">
        <span class="product-name-cell">{{ emptyCellText(row.productName) }}</span>
      </template>

      <template #column-industry="{ row }">
        {{ getIndustryLabel(row.industry) }}
      </template>

      <template #column-productType="{ row }">
        {{ getDictLabel(row.productType, product_type) || EMPTY_PLACEHOLDER }}
      </template>

      <template #column-dataSecurityLevel="{ row }">
        {{ getDictLabel(row.dataSecurityLevel, data_security_level) || emptyCellText(row.dataSecurityLevelName) }}
      </template>

      <template #column-deliveryMethod="{ row }">
        {{ getDictLabel(row.deliveryMethod, delivery_type) || EMPTY_PLACEHOLDER }}
      </template>

      <template #column-applyTime="{ row }">
        {{ formatApplyTime(row) }}
      </template>

      <template #actions="{ row }">
        <el-button v-if="row.canSubmit" type="primary" link @click="handleSubmit(row as SellerDataProductRow)">登记</el-button>
        <el-button v-if="row.canEdit" type="primary" link @click="handleEdit(row as SellerDataProductRow)">修改</el-button>

        <el-button v-if="row.canRegisterUpdate" type="primary" link @click="handleRegisterUpdate(row as SellerDataProductRow)">登记更新</el-button>
        <el-button v-if="row.canRegisterCancel" type="danger" link @click="handleRegisterCancel(row as SellerDataProductRow)">登记撤销</el-button>
        <el-button v-if="row.canDelete" type="danger" link @click="handleDelete(row as SellerDataProductRow)">删除</el-button>
        <el-button type="primary" link @click="openDetail(row as SellerDataProductRow)">详情</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script setup lang="ts" name="MerchantDataProducts">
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
  deleteSellerDataProduct,
  exportSellerDataProduct,
  getSellerDataProductPage,
  submitSellerDataProduct
} from '@/api/dataManagement/dataProducts';
import type { SellerDataProductRow } from '@/api/dataManagement/dataProducts/types';
import { saveAs } from 'file-saver';
import { blobValidate } from '@/utils/ruoyi';
import { errorCode } from '@/utils/errorCode';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import DataProductForm from './components/dataProductForm.vue';
import DataProductDetail from './components/dataProductDetail.vue';
import DataProductBatchRegisterDialog from './components/dataProductBatchRegisterDialog.vue';
import DataProductCancelDialog from './components/dataProductCancelDialog.vue';

const formVisible = ref(false);
const editingProductId = ref<number | undefined>();
const editingDraftId = ref<number | undefined>();
const detailDraftId = ref<number | undefined>();
const batchRegisterDialogRef = ref<InstanceType<typeof DataProductBatchRegisterDialog>>();
const cancelDialogRef = ref<InstanceType<typeof DataProductCancelDialog>>();

const EMPTY_PLACEHOLDER = '无';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, delivery_type, structured_data_type, data_security_level } = toRefs<any>(
  proxy?.useDict('product_type', 'delivery_type', 'structured_data_type', 'data_security_level')
);

const industryOptions = ref<IndustryCategoryOption[]>([]);

const emptyCellText = (value: unknown) => (value == null || value === '' ? EMPTY_PLACEHOLDER : String(value));

const formatApplyTime = (row: SellerDataProductRow) => emptyCellText(row.submitTime || row.draftTime);

const tableColumns: PageTableColumn[] = [
  { prop: 'productName', label: '数据产品名称', minWidth: 160, showOverflowTooltip: true, slot: 'column-productName' },
  { prop: 'description', label: '产品简介', minWidth: 110, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'productType', label: '产品类型', minWidth: 100, showOverflowTooltip: true, slot: 'column-productType' },
  { prop: 'industry', label: '行业分类', minWidth: 130, showOverflowTooltip: true, slot: 'column-industry' },
  {
    prop: 'dataSecurityLevel',
    label: '数据安全分级分类',
    minWidth: 140,
    showOverflowTooltip: true,
    slot: 'column-dataSecurityLevel'
  },
  { prop: 'productRegion', label: '地域分类', minWidth: 110, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'deliveryMethod', label: '交付方式', minWidth: 100, showOverflowTooltip: true, slot: 'column-deliveryMethod' },
  { prop: 'dataSampleFileName', label: '数据样例', minWidth: 150, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'approvalStatusName', label: '审核状态', minWidth: 100, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'applyTime', label: '申请时间', minWidth: 170, showOverflowTooltip: true, slot: 'column-applyTime' },
  { label: '操作', width: 280, align: 'center', fixed: 'right', slot: 'actions' }
];

interface DataProductQueryForm {
  productName: string;
  accessMethod: string;
  dataType: string;
  pageNum: number;
  pageSize: number;
}

const initQuery = (): DataProductQueryForm => ({
  productName: '',
  accessMethod: '',
  dataType: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<DataProductQueryForm>(initQuery());
const tableList = ref<SellerDataProductRow[]>([]);
const total = ref(0);
const loading = ref(false);
/** 导出中标记：防止重复点击导出按钮 */
const exporting = ref(false);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '数据产品名称', type: 'input', placeholder: '请输入数据产品名称' },
  {
    prop: 'accessMethod',
    label: '接入方式',
    type: 'input',
    placeholder: '请输入接入方式'
  },
  {
    prop: 'dataType',
    label: '数据类型',
    type: 'select',
    options: structured_data_type.value,
    placeholder: '请选择数据类型',
    componentProps: { filterable: true, clearable: true }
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
    const res: any = await getSellerDataProductPage({ ...queryParams });
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

const openForm = (row?: SellerDataProductRow, registerUpdate?: boolean) => {
  if (registerUpdate && row) {
    editingProductId.value = row.id;
    editingDraftId.value = undefined;
  } else if (row) {
    editingDraftId.value = row.recordType === 'DRAFT' ? row.id : undefined;
    editingProductId.value = row.recordType === 'DRAFT' ? undefined : row.id;
  } else {
    editingProductId.value = undefined;
    editingDraftId.value = undefined;
  }
  formVisible.value = true;
};

const openAddForm = () => openForm();
const openEditForm = (row: SellerDataProductRow) => openForm(row);
const openRegisterUpdate = (row: SellerDataProductRow) => openForm(row, true);

const closeForm = () => {
  formVisible.value = false;
  editingProductId.value = undefined;
  editingDraftId.value = undefined;
};

const handleFormSuccess = () => {
  closeForm();
  getListData();
};

const handleBatchRegister = () => {
  batchRegisterDialogRef.value?.open();
};

/**
 * 按当前查询条件导出数据产品登记列表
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
    const blob = await exportSellerDataProduct({ ...queryParams });
    if (blobValidate(blob)) {
      saveAs(blob as Blob, `数据产品登记列表_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }

    // 某些失败场景接口仍返回 blob，需自行转成 JSON 再提取错误信息。
    const responseText = await (blob as Blob).text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch (error) {
    console.error('数据产品登记列表导出失败：', error);
  } finally {
    exporting.value = false;
  }
};

const openDetail = (row: SellerDataProductRow) => {
  detailDraftId.value = row.id;
};

const closeDetail = () => {
  detailDraftId.value = undefined;
};

const confirmAction = async (message: string, task: () => Promise<void>) => {
  try {
    await proxy?.$modal.confirm(message);
  } catch {
    return;
  }
  try {
    await task();
  } catch {
    // 全局拦截器提示
  }
};

/** 列表「登记」：草稿直接提交 */
const handleSubmit = (row: SellerDataProductRow) =>
  confirmAction('确认提交该数据产品登记申请吗？', async () => {
    await submitSellerDataProduct({ draftId: row.id });
    ElMessage.success('提交成功');
    await getListData();
  });

const handleEdit = (row: SellerDataProductRow) => openEditForm(row);
const handleRegisterUpdate = (row: SellerDataProductRow) => openRegisterUpdate(row);
/** 打开登记撤销弹窗 */
const handleRegisterCancel = (row: SellerDataProductRow) => {
  cancelDialogRef.value?.open({ draftId: row.id });
};
/** 列表「删除」：确认后调删除草稿接口并刷新列表 */
const handleDelete = (row: SellerDataProductRow) =>
  confirmAction('是否确认删除？', async () => {
    await deleteSellerDataProduct(row.id);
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

.product-name-cell {
  color: var(--el-color-primary);
}
</style>
