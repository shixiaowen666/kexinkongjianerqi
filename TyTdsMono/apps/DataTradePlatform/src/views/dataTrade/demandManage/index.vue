<!--
  标题：      index.vue
  功能：      需求管理
  说明：      平台管理后台需求列表，包含多条件筛选、列表分页、状态展示、详情/审核/匹配数商/评估方案/下架/删除操作
  当前版本：   1.1
  开发信息：   Created by 郭旭东 2026-06-11
  修改记录：
  修改人：        郭旭东
    -  2026-06-11：参考订单审核模块完成需求管理列表与弹窗组件封装
    -  2026-06-24：使用 PageQueryForm、PageDataTable 组件优化
  修改人：        anran
    -  2026-07-16：切换至平台管理后台真实接口 platformAdminList
  修改人：        郭旭东
    -  2026-08-14：查询区改用 PageQueryForm
-->
<template>
  <div class="list-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="82px"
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
      table-class="demand-table"
      @pagination="changePage"
    >
      <template #column-orderNo="{ row }">
        <el-link v-if="row.orderNo" type="primary" :underline="false">{{ row.orderNo }}</el-link>
        <span v-else>无</span>
      </template>
      <template #column-productType="{ row }">
        <span>{{ getOptionLabel(row.productType, product_type) }}</span>
      </template>
      <template #column-industryCatId="{ row }">
        {{ getOptionLabel(row.industryCatId, industryOptions) }}
      </template>
      <template #column-demandStatus="{ row }"><dict-tag :options="demand_status" :value="String(row.demandStatus ?? '')" /></template>
      <template #actions="{ row }">
        <el-button v-hasPermi="['trade:demand:detail']" type="primary" link @click="openDetail(row)">详情</el-button>
        <el-button v-if="isMatchMerchantAllowed(row)" v-hasPermi="['trade:response:adminMatch']" type="primary" link @click="openMatchMerchant(row)">
          匹配数商
        </el-button>
        <el-button v-if="isTakeDownAllowed(row)" v-hasPermi="['trade:demand:adminDown']" type="primary" link @click="handleTakeDown(row)">
          下架
        </el-button>
      </template>
    </PageDataTable>

    <MatchSupplierDialog v-model="matchDialogVisible" :demand-id="currentMatchDemandId" @success="loadTableData" />
  </div>
</template>

<script lang="ts" setup name="DataTradeDemandManage">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, type ComponentInternalInstance, type Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import MatchSupplierDialog from './MatchSupplierDialog.vue';
/**
 * 接口调用说明：
 * 1. listPlatformAdminDemand：平台管理后台需求分页列表
 * 2. unpublishDataTradeDemand：管理方下架需求
 * 3. listIndustryCategory：行业分类树
 * 4. MatchSupplierDialog -> listAvailableSupplier / adminMatchSupplier：候选数商查询与确认匹配
 */
import {
  listPlatformAdminDemand,
  unpublishDataTradeDemand,
  type PlatformAdminDemandListItem,
  type PlatformAdminDemandListQuery
} from '@/api/dataTrade/demandManage';

interface DictOption {
  label: string;
  value: string | number;
}

interface QueryParam {
  demandNo: string;
  demandTitle: string;
  productType: string;
  industryCatId: string;
  demandStatus: string;
  demandRequesterName: string;
  createTime: string[];
  pageNum: number;
  pageSize: number;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, demand_status } = toRefs<any>(proxy?.useDict('product_type', 'demand_status'));

const router = useRouter();

// 需求状态相关常量，集中管理页面用到的状态值。
const VISIBLE_DEMAND_STATUS = ['1', '7', '8', '9', '11', '12'];
const MATCH_MERCHANT_STATUS = 7;
const TAKEDOWN_DISABLED_STATUS = 8;

// 查询表单默认值。
const initQuery = (): QueryParam => ({
  demandNo: '',
  demandTitle: '',
  productType: '',
  industryCatId: '',
  demandStatus: '',
  demandRequesterName: '',
  createTime: [],
  pageNum: 1,
  pageSize: 10
});

// 页面状态：筛选条件、表格数据、弹窗控制。
const queryParams = reactive<QueryParam>(initQuery());
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const tableList = ref<PlatformAdminDemandListItem[]>([]);
const total = ref(0);
const loading = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const matchDialogVisible = ref(false);
const currentMatchDemandId = ref<number | string>();

const tableColumns: PageTableColumn[] = [
  { prop: 'demandNo', label: '需求编号', minWidth: 150, fixed: 'left', showOverflowTooltip: true },
  { prop: 'orderNo', label: '关联订单', minWidth: 150, showOverflowTooltip: true },
  { prop: 'demandTitle', label: '需求标题', minWidth: 180, showOverflowTooltip: true },
  { prop: 'productType', label: '产品类型', minWidth: 90, showOverflowTooltip: true, slot: 'column-productType' },
  { prop: 'industryCatId', label: '行业分类', minWidth: 150, showOverflowTooltip: true, slot: 'column-industryCatId' },
  { prop: 'demandRequesterName', label: '需求方', minWidth: 120, showOverflowTooltip: true },
  { prop: 'demandStatus', label: '需求状态', minWidth: 90, showOverflowTooltip: true, slot: 'column-demandStatus' },
  { prop: 'responseCount', label: '需求响应数', width: 120, showOverflowTooltip: true },
  { prop: 'createTime', label: '创建时间', width: 180, showOverflowTooltip: true },
  { label: '操作', width: 220, fixed: 'right', slot: 'actions' }
];

const demandStatusOptions = computed(() =>
  (demand_status.value || []).filter((item: DictOption) => VISIBLE_DEMAND_STATUS.includes(String(item.value)))
);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'demandNo', label: '需求编号', type: 'input', placeholder: '请输入需求编号' },
  { prop: 'demandTitle', label: '需求标题', type: 'input', placeholder: '请输入需求标题' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value || [], placeholder: '请选择产品类型' },
  {
    prop: 'industryCatId',
    label: '行业分类',
    type: 'select',
    options: industryOptions.value,
    placeholder: '请选择行业分类'
  },
  { prop: 'demandStatus', label: '需求状态', type: 'select', options: demandStatusOptions.value, placeholder: '请选择需求状态' },
  { prop: 'demandRequesterName', label: '需求方', type: 'input', placeholder: '请输入需求方' },
  {
    prop: 'createTime',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

// 根据选项值返回页面展示文案。
const getOptionLabel = (value?: string | number, options?: DictOption[] | Ref<DictOption[]>) => {
  if (value === undefined || value === null || value === '') {
    return '无';
  }
  const optionList = Array.isArray(options) ? options : options?.value || [];
  const matched = optionList.find((item) => String(item.value) === String(value));
  return matched?.label || String(value);
};

// 操作按钮显示条件。
const isMatchMerchantAllowed = (row: PlatformAdminDemandListItem) => Number(row.demandStatus) === MATCH_MERCHANT_STATUS;
const isTakeDownAllowed = (row: PlatformAdminDemandListItem) => Number(row.demandStatus) !== TAKEDOWN_DISABLED_STATUS;

// 将表单字段转换为接口查询参数。
const buildQueryParams = (): PlatformAdminDemandListQuery => {
  const { createTime, ...rest } = queryParams;
  return {
    ...rest,
    startTime: createTime?.[0] ? `${createTime[0]} 00:00:00` : '',
    endTime: createTime?.[1] ? `${createTime[1]} 23:59:59` : ''
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listPlatformAdminDemand(buildQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

const openDetail = (row: PlatformAdminDemandListItem) => {
  router.push({
    path: `/traDemandManage/demandDetail/${row.demandId}`,
    query: { demandNo: String(row.demandNo) }
  });
};

const openMatchMerchant = (row: PlatformAdminDemandListItem) => {
  if (!row.demandId) {
    ElMessage.warning('需求ID不存在');
    return;
  }
  currentMatchDemandId.value = row.demandId;
  matchDialogVisible.value = true;
};

const handleTakeDown = async (row: PlatformAdminDemandListItem) => {
  if (!row.demandId) {
    return;
  }
  try {
    await ElMessageBox.confirm(`确认下架需求 ${row.demandNo || '-'} 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await unpublishDataTradeDemand(row.demandId);
    ElMessage.success('下架成功');
    loadTableData();
  } catch {
    // 用户取消
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

const changePage = () => {
  loadTableData();
};

onMounted(() => {
  loadIndustryOptions();
  loadTableData();
});
</script>

<style lang="scss" scoped>
.demand-table {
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
</style>
