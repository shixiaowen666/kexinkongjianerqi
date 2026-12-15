<!--
  标题：         index.vue
  功能：         合同清单页面（数商）
  说明：         对接 agreementList；详情跳转 agreementDetail 页
  当前版本：     1.3
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
    - 2026-07-21：使用 PageQueryForm、PageDataTable 改造查询区与表格
    - 2026-07-21：对接 GET /data-trade/contractTemplateByDataProvided/agreementList
    - 2026-08-13：关联数字合约与关联订单使用同一套主色链接样式，去掉下划线
    - 2026-08-13：点击关联数字合约跳转数字合约详情（传入 contractNo）
    - 2026-08-13：点击关联订单 / 数字合约跳转详情时，侧栏继续高亮合同清单
    - 2026-09-03：搜索区补充付款方式（字典 payment_method）
    - 2026-09-09：列表状态色改用 @/utils/statusTone + list-status-tone 全局样式
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-11-09 沈鑫：有效期列改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 formatValidPeriod
-->

<template>
  <div class="list-page">
    <!-- 查询区 -->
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

    <!-- 列表区 -->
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
      <!-- 关联订单：有值时用链接样式展示，无值显示占位符 -->
      <template #column-orderNo="{ row }">
        <el-button v-if="row.orderNo" type="primary" link @click="openOrderDetail(row)">{{ row.orderNo }}</el-button>
        <span v-else>无</span>
      </template>
      <!-- 关联数字合约：与关联订单同一套主色链接样式，点击跳转数字合约详情 -->
      <template #column-digitalContractNo="{ row }">
        <el-button v-if="row.digitalContractNo" type="primary" link @click="openDigitalContractDetail(row)">
          {{ row.digitalContractNo }}
        </el-button>
        <span v-else>无</span>
      </template>
      <!-- 合同金额：对 agreementAmount 做金额格式化（千分位等） -->
      <template #column-amount="{ row }">
        {{ formatAmount(row.agreementAmount) }}
      </template>
      <!-- 合同类型：将 signType 枚举转为「线上合同 / 线下合同」文案 -->
      <template #column-signType="{ row }">
        {{ getSignTypeLabel(row) }}
      </template>
      <!-- 合同状态：dict-tag（待签订 / 已签订 / 已归档） -->
      <template #column-status="{ row }"><dict-tag :options="contract_agreement_status" :value="row.status" /></template>
      <!-- 有效期：走公共组件 TimeRangeText 统一格式与 tooltip -->
      <template #column-validPeriod="{ row }">
        <TimeRangeText :start="row.validStartTime ?? ''" :end="row.validEndTime ?? ''" placeholder="无" />
      </template>
      <!-- 操作列：跳转合同详情页 -->
      <template #actions="{ row }">
        <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script setup lang="ts" name="ContractList">
import { ref, reactive, computed, getCurrentInstance, onMounted, onUnmounted, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { PageQueryForm, TimeRangeText } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { listMerchantContractAgreement } from '@/api/dataManagement/contractManage/contractList';
import {
  CONTRACT_AGREEMENT_SIGN_TYPE,
  type ContractAgreementListQuery,
  type ContractAgreementListVo,
  type ContractAgreementQueryParam
} from '@/api/dataManagement/contractManage/contractList/types';

/** 单元格空值统一展示「无」 */
const emptyCellText = (value: unknown) => (value == null || value === '' ? '无' : String(value));

type ListResponse = {
  data?: { rows?: ContractAgreementListVo[]; total?: number };
  rows?: ContractAgreementListVo[];
  total?: number;
};

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 付款方式、合同状态字典 */
const { payment_method, contract_agreement_status } = toRefs<any>(proxy?.useDict('payment_method', 'contract_agreement_status'));

/** 合同类型：1线上 / 2线下 */
const signTypeOptions = [
  { label: '线上合同', value: CONTRACT_AGREEMENT_SIGN_TYPE.ONLINE },
  { label: '线下合同', value: CONTRACT_AGREEMENT_SIGN_TYPE.OFFLINE }
];

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'agreementNo', label: '合同编号', type: 'input', placeholder: '请输入合同编号' },
  { prop: 'agreementName', label: '合同名称', type: 'input', placeholder: '请输入合同名称' },
  { prop: 'buyerName', label: '使用方', type: 'input', placeholder: '请输入使用方' },
  { prop: 'signType', label: '合同类型', type: 'select', options: signTypeOptions, placeholder: '请选择合同类型' },
  { prop: 'paymentMethod', label: '付款方式', type: 'select', options: payment_method.value || [], placeholder: '请选择付款方式' },
  {
    prop: 'status',
    label: '合同状态',
    type: 'select',
    options: contract_agreement_status.value || [],
    placeholder: '请选择合同状态'
  },
  {
    prop: 'sellerSignTime',
    label: '签订时间',
    type: 'date',
    dateType: 'date',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    placeholder: '请选择签订时间'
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

const tableColumns: PageTableColumn[] = [
  { prop: 'agreementNo', label: '合同编号', minWidth: 140, fixed: 'left', showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'agreementName', label: '合同名称', minWidth: 140, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'orderNo', label: '关联订单', minWidth: 150, showOverflowTooltip: true, slot: 'column-orderNo' },
  { prop: 'digitalContractNo', label: '关联数字合约', minWidth: 140, showOverflowTooltip: true, slot: 'column-digitalContractNo' },
  { prop: 'buyerName', label: '使用方', minWidth: 140, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'agreementAmount', label: '合同金额', minWidth: 120, slot: 'column-amount' },
  { prop: 'signType', label: '合同类型', minWidth: 100, slot: 'column-signType' },
  { prop: 'paymentMethodLabel', label: '付款方式', minWidth: 100, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'status', label: '状态', minWidth: 100, slot: 'column-status' },
  { prop: 'sellerSignTime', label: '签订时间', minWidth: 180, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'validStartTime', label: '有效期', minWidth: 240, slot: 'column-validPeriod', showOverflowTooltip: true },
  { label: '操作', minWidth: 80, fixed: 'right', slot: 'actions' }
];

const initQuery = (): ContractAgreementQueryParam => ({
  agreementNo: '',
  agreementName: '',
  buyerName: '',
  signType: '',
  paymentMethod: '',
  status: '',
  sellerSignTime: '',
  validPeriod: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ContractAgreementQueryParam>(initQuery());
const tableList = ref<ContractAgreementListVo[]>([]);
const total = ref(0);
const loading = ref(false);

/** 组装列表入参（日期控件拆成接口字段） */
const buildListQuery = (): ContractAgreementListQuery => {
  const [validBeginTime, validEndTime] = queryParams.validPeriod?.length === 2 ? queryParams.validPeriod : ['', ''];
  return {
    agreementNo: queryParams.agreementNo || undefined,
    agreementName: queryParams.agreementName || undefined,
    buyerName: queryParams.buyerName || undefined,
    signType: queryParams.signType || undefined,
    paymentMethod: queryParams.paymentMethod || undefined,
    status: queryParams.status || undefined,
    sellerSignTimeBegin: queryParams.sellerSignTime || undefined,
    sellerSignTimeEnd: queryParams.sellerSignTime || undefined,
    validBeginTime: validBeginTime || undefined,
    validEndTime: validEndTime || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 拉取合同清单分页 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listMerchantContractAgreement(buildListQuery());
    const data = (res as ListResponse)?.data || res;
    tableList.value = data?.rows ?? [];
    total.value = Number(data?.total ?? 0);
  } catch (err) {
    console.error('合同清单列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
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

/** 金额展示 */
const formatAmount = (amount?: number) => {
  if (amount == null || Number.isNaN(Number(amount))) return '无';
  return `¥ ${Number(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** 跳转订单详情（走合同清单子路由，侧栏保持高亮合同清单） */
const openOrderDetail = (row: ContractAgreementListVo) => {
  if (row.orderId == null || row.orderId === '') {
    ElMessage.warning('未找到关联订单 ID');
    return;
  }
  router.push({ path: '/merContractManage/orderDetail', query: { id: String(row.orderId) } });
};

/** 跳转数字合约详情（组件必填参数 contractNo） */
const openDigitalContractDetail = (row: ContractAgreementListVo) => {
  if (!row.digitalContractNo) {
    ElMessage.warning('未找到关联数字合约');
    return;
  }
  router.push(`/merContractManage/digitalContractDetail/${encodeURIComponent(row.digitalContractNo)}`);
};


/** 类型文案：优先接口 signTypeLabel */
const getSignTypeLabel = (row: ContractAgreementListVo) => {
  return row.signTypeLabel || signTypeOptions.find((item) => item.value === String(row.signType ?? ''))?.label || row.signType || '无';
};

/**
 * 详情：跳转合同详情页
 * 详情页读取 query.id，请求 agreementDetail
 */
const handleDetail = (row: ContractAgreementListVo) => {
  if (row.id == null || row.id === '') {
    ElMessage.warning('未找到合同 ID');
    return;
  }
  router.push({
    path: '/merContractManage/contractDetail',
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
