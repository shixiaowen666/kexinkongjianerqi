<!--
  标题：         index.vue
  功能：         卖方数据管理 - 数据产品列表
  说明：         列表 + 数据产品登记/批量登记 + 操作列
  当前版本：     1.1
  创建人：       yaolei
  创建信息：     Created on 2026-12-04
-->
<template>
  <DataProductBatchRegisterDialog ref="batchRegisterDialogRef" @success="getListData" />
  <DataProductForm
    v-if="formVisible"
    :product-id="editingProductId"
    :draft-id="editingDraftId"
    @back="closeForm"
    @success="handleFormSuccess"
  />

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
          </div>
          <span class="toolbar-hint">如需上架产品，请点击工作台进入数据交易平台</span>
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

      <template #column-registerStatus="{ row }">
        {{ emptyCellText(row.registerStatus) }}
      </template>

      <template #column-applyTime="{ row }">
        {{ formatApplyTime(row) }}
      </template>

      <template #actions="{ row }">
        <el-button v-if="row.canSubmit" type="primary" link @click="handleSubmit(row as SellerDataProductRow)">登记</el-button>
        <el-button v-if="row.canEdit" type="primary" link @click="handleEdit(row as SellerDataProductRow)">修改</el-button>
        <el-button v-if="row.canRegisterUpdate" type="primary" link @click="handleRegisterUpdate(row as SellerDataProductRow)">
          登记更新
        </el-button>
        <el-button v-if="row.canRegisterCancel" type="danger" link @click="handleRegisterCancel(row as SellerDataProductRow)">
          登记撤销
        </el-button>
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
import { getSellerDataProductPage, submitSellerDataProduct } from '@/api/dataManagement/dataProducts';
import type { SellerDataProductRow } from '@/api/dataManagement/dataProducts/types';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import DataProductForm from './components/dataProductForm.vue';
import DataProductBatchRegisterDialog from './components/dataProductBatchRegisterDialog.vue';

const formVisible = ref(false);
const editingProductId = ref<number | undefined>();
const editingDraftId = ref<number | undefined>();
const batchRegisterDialogRef = ref<InstanceType<typeof DataProductBatchRegisterDialog>>();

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
  { prop: 'description', label: '产品简介', minWidth: 140, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'productType', label: '产品类型', minWidth: 100, showOverflowTooltip: true, slot: 'column-productType' },
  { prop: 'industry', label: '行业分类', minWidth: 160, showOverflowTooltip: true, slot: 'column-industry' },
  {
    prop: 'dataSecurityLevel',
    label: '数据安全分级分类',
    minWidth: 140,
    showOverflowTooltip: true,
    slot: 'column-dataSecurityLevel'
  },
  { prop: 'productRegion', label: '地域分类', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'deliveryMethod', label: '交付方式', minWidth: 110, showOverflowTooltip: true, slot: 'column-deliveryMethod' },
  { prop: 'dataSampleName', label: '数据样例', minWidth: 140, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'registerStatus', label: '产品状态', minWidth: 100, showOverflowTooltip: true, slot: 'column-registerStatus' },
  { prop: 'approvalStatusName', label: '审批状态', minWidth: 100, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'applyTime', label: '申请时间', minWidth: 170, showOverflowTooltip: true, slot: 'column-applyTime' },
  { label: '操作', width: 240, align: 'center', fixed: 'right', slot: 'actions' }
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
/** 登记撤销待对接 close 弹窗 */
const handleRegisterCancel = (_row: SellerDataProductRow) => {};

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
}

.toolbar-hint {
  color: #909399;
  font-size: 14px;
  line-height: 32px;
  flex-shrink: 0;
}

.product-name-cell {
  color: var(--el-color-primary);
}
</style>