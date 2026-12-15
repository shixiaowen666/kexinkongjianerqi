<!--
  标题：      index.vue
  功能：      使用方合同管理列表
  说明：      对接 GET /data-trade/contractTemplateByUser/agreementList；列表直接使用接口 VO
  当前版本：   1.2
  开发信息：   Created by jiwei 2026-06-11
  修改记录：
    - 2026-07-21：对接使用方合同清单列表接口，去掉 mock
    - 2026-07-21：按规范抽离工具到 src/utils/userCenter/contractManage，补齐注释
    - 2026-09-09：列表状态色改用 @/utils/statusTone + list-status-tone 全局样式
    - 2026-09-16：空值展示由“-”改为“无”
-->
<template>
  <div class="list-page">
    <!-- 查询区：字段名与列表接口入参一致 -->
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="110px"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- 表格区：直接绑定接口 VO -->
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
      <template #column-amount="{ row }">
        {{ formatAmount(row.agreementAmount) }}
      </template>
      <template #column-signType="{ row }">
        {{ resolveSignTypeLabel(row) }}
      </template>
      <template #column-status="{ row }"><dict-tag :options="contract_agreement_status" :value="row.status" /></template>
      <template #column-validPeriod="{ row }">
        <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
        <TimeRangeText :start="row.validStartTime ?? ''" :end="row.validEndTime ?? ''" placeholder="无" />
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script setup lang="ts" name="ContractManage">
import { ref, computed, getCurrentInstance, reactive, onMounted, onUnmounted, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { PageQueryForm, TimeRangeText } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { listUserContractAgreement } from '@/api/userCenter/contractManage';
import type { ContractAgreementListVo, UserContractAgreementQueryParam } from '@/api/userCenter/contractManage/types';
import { SIGN_TYPE_OPTIONS, USER_CONTRACT_DETAIL_PATH } from '@/utils/userCenter/contractManage/constants';
import { formatAmount, resolveSignTypeLabel } from '@/utils/userCenter/contractManage/format';
import { buildUserContractListQuery } from '@/utils/userCenter/contractManage/query';

/** 单元格空值统一展示「无」 */
const emptyCellText = (value: unknown) => (value == null || value === '' ? '无' : String(value));

/** 列表接口响应信封（兼容 data.rows / 顶层 rows） */
type ListResponse = {
  data?: { rows?: ContractAgreementListVo[]; total?: number };
  rows?: ContractAgreementListVo[];
  total?: number;
};

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 合同状态字典（待签订 / 已签订 / 已归档） */
const { contract_agreement_status } = toRefs<any>(proxy?.useDict('contract_agreement_status'));

/** 查询表单字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'agreementNo', label: '合同编号', type: 'input', placeholder: '请输入合同编号' },
  { prop: 'agreementName', label: '合同名称', type: 'input', placeholder: '请输入合同名称' },
  { prop: 'sellerName', label: '签约方', type: 'input', placeholder: '请输入签约方' },
  { prop: 'signType', label: '合同类型', type: 'select', options: [...SIGN_TYPE_OPTIONS], placeholder: '请选择合同类型' },
  { prop: 'status', label: '合同状态', type: 'select', options: contract_agreement_status.value || [], placeholder: '请选择合同状态' },
  {
    prop: 'signTimeRange',
    label: '签订时间',
    type: 'daterange',
    dateType: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  {
    prop: 'validPeriod',
    label: '有效期范围',
    type: 'daterange',
    dateType: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 表格列配置（prop 与接口 VO 字段一致） */
const tableColumns: PageTableColumn[] = [
  { prop: 'agreementNo', label: '合同编号', minWidth: 140, fixed: 'left', showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'agreementName', label: '合同名称', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'orderNo', label: '关联订单', minWidth: 140, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'digitalContractNo', label: '关联数字合约', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'sellerCompanyName', label: '签约方', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'agreementAmount', label: '合同金额', minWidth: 120, slot: 'column-amount' },
  { prop: 'signType', label: '合同类型', minWidth: 100, slot: 'column-signType' },
  { prop: 'paymentMethodLabel', label: '付款方式', minWidth: 100, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'status', label: '状态', minWidth: 100, slot: 'column-status' },
  { prop: 'sellerSignTime', label: '签订时间', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'validStartTime', label: '有效期', minWidth: 200, slot: 'column-validPeriod' },
  { label: '操作', minWidth: 80, fixed: 'right', slot: 'actions' }
];

/** 初始化筛选条件 */
const initQuery = (): UserContractAgreementQueryParam => ({
  agreementNo: '',
  agreementName: '',
  sellerName: '',
  signType: '',
  status: '',
  signTimeRange: [],
  validPeriod: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<UserContractAgreementQueryParam>(initQuery());
const tableList = ref<ContractAgreementListVo[]>([]);
const total = ref(0);
const loading = ref(false);

/** 拉取使用方合同清单分页（直接使用接口 VO，不做字段映射） */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listUserContractAgreement(buildUserContractListQuery(queryParams));
    const data = (res as ListResponse)?.data || res;
    tableList.value = data?.rows ?? [];
    total.value = Number(data?.total ?? 0);
  } catch (err) {
    console.error('使用方合同清单列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 查询：重置页码后刷新列表 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置筛选条件并刷新 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 分页变更 */
const changePage = () => {
  loadTableData();
};

/**
 * 跳转合同详情
 * 详情页读取 query.id，请求 agreementDetail
 */
const handleDetail = (row: ContractAgreementListVo) => {
  if (row.id == null || row.id === '') {
    ElMessage.warning('未找到合同 ID');
    return;
  }
  router.push({
    path: USER_CONTRACT_DETAIL_PATH,
    query: {
      id: String(row.id),
      ...(row.agreementName ? { agreementName: row.agreementName } : {})
    }
  });
};

onMounted(() => {
  loadTableData();
});

onUnmounted(() => {
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped>
// 本页查询区：card body 无 padding，补回表单内边距，避免收起后顶部贴边
:deep(.query-card .query-form) {
  padding: 16px;
}
</style>
