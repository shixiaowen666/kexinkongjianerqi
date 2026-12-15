<!--
  标题：      index.vue
  功能：      体验产品管理
  说明：      数商管理中心体验产品列表，包含多条件筛选、服务端分页、状态展示、详情、上架、更新和下架操作
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-21
  修改记录：
  修改人：        anran
  - 2026-08-21：接入体验产品管理真实接口，补充字典状态展示与详情跳转
  - 2026-08-21：产品 ID 改为字符串透传，避免长整型精度丢失
  - 2026-09-01：新增产品标签查询与列表字典显示
  - 2026-09-01：新增产品标签查询与列表字典显示
  修改人：        郭旭东
  - 2026-09-23：列表空值统一展示「无」（体验次数、价格、评分等）
-->
<template>
  <div class="list-page product-management">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="95px"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
      reset-button-type="primary"
    />

    <PageDataTable
      :data="products"
      :columns="tableColumns"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      table-class="product-table"
      row-key="prodId"
      @pagination="getList"
    >
      <template #column-productType="{ row }">{{ getDictLabel(row.productType, product_type) || '无' }}</template>
      <template #column-productLabel="{ row }">{{ getDictLabel(row.productLabel, product_label) || '无' }}</template>
      <template #column-experienceLimit="{ row }">{{ row.experienceLimit?.toLocaleString() ?? '无' }}</template>
      <template #column-experiencePrice="{ row }">{{ formatExperiencePrice(row.experiencePrice) }}</template>
      <template #column-score="{ row }"
        ><div class="score-cell">
          <template v-if="getRating(row.rating) !== null">
            <el-rate :model-value="getRating(row.rating) ?? 0" allow-half disabled :max="5" :colors="['#fd7031', '#fd7031', '#fd7031']" />
            <span>{{ getRating(row.rating) }}分</span>
          </template>
          <span v-else>无</span>
        </div></template
      >
      <template #column-status="{ row }"><dict-tag :options="data_product_experience_status" :value="row.experienceStatus" /></template>
      <template #actions="{ row }"
        ><el-button link type="primary" @click="goToDetail(row)">详情</el-button>
        <el-button v-if="row.canUpdate" link type="primary" @click="handleUpdate(row)">更新</el-button>
        <el-button v-if="row.canOnline" link type="primary" @click="handleOnline(row)">上架</el-button>
        <el-button v-if="row.canOffline" link type="primary" @click="handleOffline(row)">下架</el-button></template
      >
    </PageDataTable>

    <ExperiencePolicyDialog ref="policyDialog" @save="handlePolicySave" />
  </div>
</template>

<script lang="ts" setup name="ExperienceProductManagement">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { getDictLabel } from '@/utils/dict';
import ExperiencePolicyDialog from './components/ExperiencePolicyDialog.vue';
import {
  listProductExperience,
  submitProductExperienceOffline,
  submitProductExperienceOnline,
  submitProductExperienceUpdate,
  type DataProductExperienceConfigBo,
  type DataProductExperienceQuery,
  type DataProductExperienceVo
} from '@/api/merchantCenter/productExperience';

const router = useRouter();
const products = ref<DataProductExperienceVo[]>([]);
const total = ref(0);
const loading = ref(false);
const policyDialog = ref<InstanceType<typeof ExperiencePolicyDialog>>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, product_label, data_product_experience_status } = toRefs<any>(
  proxy?.useDict('product_type', 'product_label', 'data_product_experience_status')
);

/** 将接口返回的字符串或数值评分转换为合法数值。 */
const getRating = (rating: string | number | undefined) => {
  if (rating == null || rating === '') return null;
  const value = Number(rating);
  return Number.isFinite(value) && value >= 0 && value <= 5 ? value : null;
};

/** 体验价格展示：价格为 0（含字符串形式）时显示"免费"，否则显示金额；无值显示「无」。 */
const formatExperiencePrice = (price?: number | string | null) => {
  if (price == null || price === '') return '无';
  const value = Number(price);
  if (Number.isFinite(value) && value === 0) return '免费';
  return `￥${price}`;
};

/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

const queryParams = reactive<DataProductExperienceQuery & { updateTimeRange: string[] }>({
  productName: '',
  productType: '',
  productLabel: '',
  providerName: '',
  experienceStatus: '',
  updateTimeRange: [],
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '体验产品名称', type: 'input', placeholder: '请输入体验产品名称' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'productLabel', label: '产品标签', type: 'select', options: product_label.value, placeholder: '请选择产品标签' },
  { prop: 'providerName', label: '数商名称', type: 'input', placeholder: '请输入数商名称' },
  { prop: 'experienceStatus', label: '状态', type: 'select', options: data_product_experience_status.value, placeholder: '请选择状态' },
  {
    prop: 'updateTimeRange',
    label: '更新时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '至',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

const tableColumns: PageTableColumn[] = [
  { type: 'index', label: '序号', width: 60, fixed: 'left' },
  { prop: 'productName', label: '体验产品名称', minWidth: 210, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'productType', label: '产品类型', minWidth: 90, showOverflowTooltip: true, slot: 'column-productType' },
  { prop: 'productLabel', label: '产品标签', minWidth: 90, showOverflowTooltip: true, slot: 'column-productLabel' },
  { prop: 'providerName', label: '数商名称', minWidth: 120, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'experiencePrice', label: '体验价格', minWidth: 90, slot: 'column-experiencePrice' },
  { prop: 'experienceLimit', label: '体验次数', minWidth: 90, slot: 'column-experienceLimit' },
  { prop: 'rating', label: '评分', minWidth: 180, slot: 'column-score' },
  { prop: 'experienceStatus', label: '状态', minWidth: 90, slot: 'column-status' },
  { prop: 'updateTime', label: '更新时间', width: 170, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { label: '操作', width: 180, fixed: 'right', slot: 'actions' }
];

const getList = async () => {
  loading.value = true;
  try {
    const { updateTimeRange, ...params } = queryParams;
    const response = await listProductExperience({
      ...params,
      beginUpdateTime: updateTimeRange[0] || undefined,
      endUpdateTime: updateTimeRange[1] || undefined
    });
    products.value = response.rows ?? [];
    total.value = response.total ?? 0;
  } finally {
    loading.value = false;
  }
};

const handleSearch = async () => {
  queryParams.pageNum = 1;
  await getList();
};
const handleReset = async () => {
  Object.assign(queryParams, {
    productName: '',
    productType: '',
    productLabel: '',
    providerName: '',
    experienceStatus: '',
    updateTimeRange: [],
    pageNum: 1,
    pageSize: 10
  });
  await getList();
};
const handleOnline = (product: DataProductExperienceVo) => {
  policyDialog.value?.open(product, 'online');
};
const handleOffline = async (product: DataProductExperienceVo) => {
  if (product.prodId == null) return;
  try {
    await ElMessageBox.confirm(`确认下架体验产品 ${product.productName || ''} 吗？`, '下架确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return;
  }
  await submitProductExperienceOffline(product.prodId);
  ElMessage.success('下架申请已提交');
  await getList();
};
const handleUpdate = (product: DataProductExperienceVo) => {
  policyDialog.value?.open(product, 'update');
};
const handlePolicySave = async (data: DataProductExperienceConfigBo, operation: 'online' | 'update') => {
  if (operation === 'online') {
    await submitProductExperienceOnline(data);
  } else {
    await submitProductExperienceUpdate(data);
  }
  ElMessage.success(operation === 'online' ? '上架申请已提交' : '更新申请已提交');
  await getList();
};
const goToDetail = (product: DataProductExperienceVo) => {
  if (product.prodId == null) return;
  router.push({
    name: 'MerchantExperienceProductDetail',
    params: { prodId: String(product.prodId) },
    query: { activeMenu: router.currentRoute.value.path }
  });
};

onMounted(getList);
</script>

<style lang="scss" scoped>
.product-management {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 12px;
  overflow: hidden;
  color: #30343b;
}
.product-table {
  color: #334155;
  font-size: 14px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
    white-space: nowrap;
  }

  :deep(.el-table__row) {
    height: 58px;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}
.score-cell {
  display: inline-flex;
  align-items: center;
  gap: 14px;
}
.score-cell :deep(.el-rate) {
  --el-rate-icon-size: 16px;
}
.score-cell :deep(.el-rate__icon) {
  margin-right: 3px;
}
.score-cell span {
  color: #4e5969;
}
.status {
  display: inline-flex;
  align-items: center;
  color: #42c96e;
}
.status::before {
  width: 6px;
  height: 6px;
  margin-right: 8px;
  content: '';
  background: currentColor;
  border-radius: 50%;
}
.status.pending {
  color: #f4a62a;
}
@media (max-width: 1050px) {
  .product-management {
    height: auto;
    min-height: 100%;
    overflow: auto;
  }
}
@media (max-width: 640px) {
  .product-management {
    padding: 8px;
  }
}
</style>
