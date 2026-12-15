<!--
  标题：      index.vue
  功能：      体验产品管理
  说明：      交易后台体验产品列表，包含多条件筛选、服务端分页、状态展示、详情和下架操作
  当前版本：   1.3
  开发信息：   Created by anran 2026-08-21
  修改记录：
  修改人：        anran
  - 2026-08-21：接入交易后台体验产品列表与下架接口，移除本地 mock 数据
  - 2026-08-21：新增独立详情路由，产品 ID 使用字符串传递
  - 2026-09-01：新增产品标签查询与列表字典显示
  修改人：        吴威振
  - 2026-09-15：下架前查询审批类型，按返回值展示不同二次确认弹窗
  修改人：        郭旭东
  - 2026-09-23：产品类型/标签空值兜底展示「无」
  修改人：        沈鑫
  - 2026-11-24：isListed 业务判断改按码值（experienceStatus === '1'），移除中文比对与状态列遗留圆点样式
-->
<template>
  <div class="list-page product-management">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="95px"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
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
        <el-button v-if="isListed(row)" link type="primary" @click="handleOffline(row)">下架</el-button></template
      >
    </PageDataTable>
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
import {
  getDataTradeProductExperienceApprovalType,
  listDataTradeProductExperience,
  offlineDataTradeProductExperience,
  type DataTradeProductExperienceQuery,
  type DataTradeProductExperienceVo
} from '@/api/dataTrade/productExperience';

/** 页面路由实例，用于跳转详情页。 */
const router = useRouter();
/** 当前分页的体验产品数据。 */
const products = ref<DataTradeProductExperienceVo[]>([]);
/** 服务端返回的总记录数。 */
const total = ref(0);
/** 列表请求进行中的加载状态。 */
const loading = ref(false);
/** 当前组件实例，用于读取产品类型和体验状态字典。 */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 产品类型与体验状态的字典选项。 */
const { product_type, product_label, data_product_experience_status } = toRefs<any>(
  proxy?.useDict('product_type', 'product_label', 'data_product_experience_status')
);

/** 将接口返回的字符串或数值评分转换为合法数值。 */
const getRating = (rating: string | number | undefined) => {
  if (rating == null || rating === '') return null;
  const value = Number(rating);
  return Number.isFinite(value) && value >= 0 && value <= 5 ? value : null;
};

/** 列表筛选条件与服务端分页参数。 */
const queryParams = reactive<DataTradeProductExperienceQuery & { updateTimeRange: string[] }>({
  productName: '',
  productType: '',
  productLabel: '',
  providerName: '',
  experienceStatus: '',
  updateTimeRange: [],
  pageNum: 1,
  pageSize: 10
});

/** 查询表单字段配置。 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '体验产品名称', type: 'input', placeholder: '请输入体验产品名称' },
  {
    prop: 'productType',
    label: '产品类型',
    type: 'select',
    options: product_type.value,
    placeholder: '请选择产品类型'
  },
  {
    prop: 'productLabel',
    label: '产品标签',
    type: 'select',
    options: product_label.value,
    placeholder: '请选择产品标签'
  },
  { prop: 'providerName', label: '数据名称', type: 'input', placeholder: '请输入数据名称' },
  {
    prop: 'experienceStatus',
    label: '状态',
    type: 'select',
    options: data_product_experience_status.value,
    placeholder: '请选择状态'
  },
  {
    prop: 'updateTimeRange',
    label: '更新时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 产品列表表格列配置。 */
const tableColumns: PageTableColumn[] = [
  { type: 'index', label: '序号', width: 60, fixed: 'left' },
  { prop: 'productName', label: '体验产品名称', minWidth: 270, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'productType', label: '产品类型', minWidth: 120, showOverflowTooltip: true, slot: 'column-productType' },
  { prop: 'productLabel', label: '产品标签', minWidth: 120, showOverflowTooltip: true, slot: 'column-productLabel' },
  { prop: 'providerName', label: '数据名称', minWidth: 150, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'experienceLimit', label: '体验次数', minWidth: 120, slot: 'column-experienceLimit' },
  { prop: 'rating', label: '评分', minWidth: 180, slot: 'column-score' },
  { prop: 'experienceStatus', label: '状态', minWidth: 90, slot: 'column-status' },
  { prop: 'updateTime', label: '更新时间', width: 180, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { label: '操作', width: 120, fixed: 'right', slot: 'actions' }
];

/** 查询当前筛选条件和页码对应的产品列表。 */
const getList = async () => {
  loading.value = true;
  try {
    const { updateTimeRange, ...params } = queryParams;
    const response = await listDataTradeProductExperience({
      ...params,
      beginUpdateTime: updateTimeRange[0] || undefined,
      endUpdateTime: updateTimeRange[1] || undefined
    });
    products.value = response.rows ?? [];
    total.value = response.total ?? 0;
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '体验产品列表查询失败');
  } finally {
    loading.value = false;
  }
};
/** 提交筛选条件并返回第一页。 */
const handleSearch = async () => {
  queryParams.pageNum = 1;
  await getList();
};
/** 清空筛选条件并重新查询默认列表。 */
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
/** 判断产品是否为已上架状态，以决定是否显示下架操作。 */
const isListed = (product: DataTradeProductExperienceVo) => String(product.experienceStatus) === '1';

/** 跳转对应在途审核详情页（审核模式）。 */
const goToExperienceReviewDetail = (recordId: string | number) => {
  router.push({
    path: `/dataTradeExperienceReviewDetail/detail/${String(recordId)}`,
    query: { mode: 'audit' }
  });
};

/**
 * 下架指定产品：先查询审批状态，再按返回值展示不同二次确认文案。
 * @description hasPendingApproval 为 false 可直接下架；true 时按 UPDATE/OFFLINE 提示并跳转审核页
 */
const handleOffline = async (product: DataTradeProductExperienceVo) => {
  if (product.prodId == null) return;

  let hasPendingApproval = false;
  let approvalType = '';
  let recordId: string | number | undefined;
  try {
    const response = await getDataTradeProductExperienceApprovalType(product.prodId);
    hasPendingApproval = Boolean(response.data?.hasPendingApproval);
    approvalType = String(response.data?.approvalType ?? '');
    recordId = response.data?.recordId;
  } catch {
    return;
  }

  if (!hasPendingApproval) {
    try {
      await ElMessageBox.confirm('下架后，该体验产品将立即停止对外展示。', '确认下架该体验产品？', {
        confirmButtonText: '确认下架',
        cancelButtonText: '取消',
        type: 'warning'
      });
    } catch {
      return;
    }
    try {
      await offlineDataTradeProductExperience(product.prodId);
      ElMessage.success('下架成功');
      await getList();
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '下架失败');
    }
    return;
  }

  if (approvalType === 'OFFLINE' || approvalType === 'UPDATE') {
    const tip = approvalType === 'OFFLINE' ? '请先处理该体验产品的下架申请，再执行下架操作。' : '请先处理该体验产品的更新申请，再执行下架操作。';
    try {
      await ElMessageBox.confirm(tip, '该体验产品有在途审批', {
        confirmButtonText: '去处理',
        cancelButtonText: '取消',
        type: 'warning'
      });
    } catch {
      return;
    }
    if (recordId == null || recordId === '') {
      ElMessage.warning('未获取到审核记录，请前往体验产品审核处理');
      router.push('/dataTradeAudit/productexperiencereview');
      return;
    }
    goToExperienceReviewDetail(recordId);
    return;
  }

  ElMessage.warning('当前产品暂不可下架，请稍后重试');
};
/** 使用字符串产品 ID 跳转详情页，避免长整型精度丢失。 */
const goToDetail = (product: DataTradeProductExperienceVo) => {
  if (product.prodId == null) return;
  router.push({
    name: 'DataTradeExperienceProductDetail',
    params: { prodId: String(product.prodId) },
    query: { activeMenu: router.currentRoute.value.path }
  });
};

/** 页面加载后查询首屏列表。 */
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
    height: 44px;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}
.score-cell {
  display: inline-flex;
  align-items: center;
  gap: 13px;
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
