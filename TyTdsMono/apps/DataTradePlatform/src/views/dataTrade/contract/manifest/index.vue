<!--
  标题：         合同清单管理
  功能：         查询并展示合同清单列表（平台方）
  说明：         PageQueryForm + PageDataTable；对接 agreementList / agreementStat
  当前版本：     1.2
  创建信息：     Created by 姚磊 on 2026-06-11
  修改人：       沈鑫
  修改记录：
    - 2026-07-21：使用公共查询/表格组件改造，对接平台方合同清单接口
    - 2026-07-28：线上合同下载直接调导出接口；线下合同仍弹窗选择买卖方
    - 2026-08-13：关联数字合约跳转详情；关联订单/数字合约详情侧栏保持高亮合同清单
    - 2026-09-03：搜索区补充付款方式（字典 payment_method）
    - 2026-09-07：联调 agreementStat，统计随列表筛选条件刷新
    - 2026-09-07：列表「使用方」前增加「提供方」列（sellerName）
    - 2026-09-09：列表状态色改用 @/utils/statusTone + list-status-tone 全局样式
    -  2026-09-15：空值展示由“-”改为“无”
    - 2026-10-19：线下合同导出弹窗改为双栏预览，确认后下载所选合同方
    - 2026-10-22：关联数字合约改为纯文本展示，不可点击跳转
    - 2026-10-22：列表有效期只展示日期，去掉时分秒
    - 2026-11-10：关联数字合约恢复主色可点击，跳转数字合约详情 -yaolei
    - 2026-11-09：有效期列改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 formatValidPeriod/formatDateOnly
-->

<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="100px"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <div class="summary-bar">
      <span class="summary-item"
        >合同数量：<em>{{ summaryText.count }}</em></span
      >
      <span class="summary-item"
        >合同金额：<em>{{ summaryText.amountText }}</em></span
      >
    </div>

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
      <template #column-orderNo="{ row }">
        <span v-if="row.orderNo" class="link-text" @click="openOrderDetail(row)">{{ row.orderNo }}</span>
        <span v-else>无</span>
      </template>
      <!-- 关联数字合约：主色可点；用 link-text 才能在单元格内省略号截断 -->
      <template #column-digitalContractNo="{ row }">
        <span v-if="row.digitalContractNo" class="link-text" @click="openDigitalContractDetail(row)">{{ row.digitalContractNo }}</span>
        <span v-else>无</span>
      </template>
      <template #column-signType="{ row }">
        {{ getSignTypeLabel(row) }}
      </template>
      <template #column-status="{ row }"><dict-tag :options="contract_agreement_status" :value="row.status" /></template>
      <template #column-validPeriod="{ row }">
        <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
        <TimeRangeText :start="row.validStartTime ?? ''" :end="row.validEndTime ?? ''" placeholder="无" />
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="openDetail(row)">详情</el-button>
        <el-button type="primary" link :loading="exportingRowId === row.id" @click="handleDownload(row)">下载</el-button>
      </template>
    </PageDataTable>

    <ExportContractSettingDialog
      v-model="exportDialogVisible"
      v-model:party-type="exportPartyType"
      :exporting="exporting"
      :loading="exportPreviewLoading"
      :seller="exportSellerFile"
      :buyer="exportBuyerFile"
      @confirm="handleStartExport"
    />
  </div>
</template>
<script setup lang="ts" name="DataTradeContractList">
import { computed, getCurrentInstance, onMounted, onUnmounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import { PageQueryForm, TimeRangeText } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import ExportContractSettingDialog from './components/exportContractSettingDialog.vue';
import type { ContractExportPreviewFile } from './components/exportContractSettingDialog.vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import {
  exportPlatformContractAgreement,
  getPlatformContractAgreementDetail,
  getPlatformContractAgreementStat,
  listPlatformContractAgreement
} from '@/api/dataTrade/contract/manifest';
import {
  CONTRACT_AGREEMENT_PARTY_TYPE,
  CONTRACT_AGREEMENT_SIGN_TYPE,
  type ContractAgreementListQuery,
  type ContractAgreementListVo,
  type ContractAgreementPartyType,
  type ContractAgreementStatQuery,
  type ContractAgreementStatVo,
  type PlatformContractAgreementQueryParam
} from '@/api/dataTrade/contract/manifest/types';
import { blobValidate } from '@/utils/ruoyi';

/** 单元格空值统一展示「无」 */
const emptyCellText = (value: unknown) => (value == null || value === '' ? '无' : String(value));

type ListResponse = {
  data?: { rows?: ContractAgreementListVo[]; total?: number };
  rows?: ContractAgreementListVo[];
  total?: number;
};

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 付款方式字典，与列表 paymentMethodLabel 同源 */
const { payment_method, contract_agreement_status } = toRefs<any>(proxy?.useDict('payment_method', 'contract_agreement_status'));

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
  { prop: 'agreementName', label: '合同名称', minWidth: 150, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'orderNo', label: '关联订单', minWidth: 150, showOverflowTooltip: true, slot: 'column-orderNo' },
  { prop: 'digitalContractNo', label: '关联数字合约', minWidth: 180, showOverflowTooltip: true, slot: 'column-digitalContractNo' },
  { prop: 'sellerName', label: '提供方', minWidth: 150, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'buyerName', label: '使用方', minWidth: 150, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'agreementAmount', label: '合同金额', minWidth: 130, slot: 'column-amount' },
  { prop: 'signType', label: '合同类型', minWidth: 100, slot: 'column-signType' },
  { prop: 'paymentMethodLabel', label: '付款方式', minWidth: 100, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'status', label: '状态', minWidth: 100, slot: 'column-status' },
  { prop: 'sellerSignTime', label: '签订时间', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'validStartTime', label: '有效期', minWidth: 200, showOverflowTooltip: true, slot: 'column-validPeriod' },
  { label: '操作', minWidth: 120, fixed: 'right', slot: 'actions' }
];

const initQuery = (): PlatformContractAgreementQueryParam => ({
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

const queryParams = reactive<PlatformContractAgreementQueryParam>(initQuery());
const tableList = ref<ContractAgreementListVo[]>([]);
const total = ref(0);
const loading = ref(false);
const stat = ref<ContractAgreementStatVo>({});

const exportDialogVisible = ref(false);
const exporting = ref(false);
/** 列表行内下载中的合同 id（避免所有行同时 loading） */
const exportingRowId = ref<number | string | null>(null);
const exportPartyType = ref<ContractAgreementPartyType>(CONTRACT_AGREEMENT_PARTY_TYPE.SELLER);
const exportTargetId = ref<number | string>('');
const exportTargetNo = ref('');
const exportPreviewLoading = ref(false);
const exportSellerFile = ref<ContractExportPreviewFile>({});
const exportBuyerFile = ref<ContractExportPreviewFile>({});
/** 丢弃已关闭弹窗后返回的详情，避免串到下一次预览 */
let exportPreviewToken = 0;

const summaryText = computed(() => {
  const count = Number(stat.value.agreementCount ?? 0);
  const amount = Number(stat.value.agreementAmount ?? 0);
  return {
    count,
    amountText: amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  };
});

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

/** 统计查询：与列表筛选一致，不含分页 */
const buildStatQuery = (): ContractAgreementStatQuery => {
  const { pageNum: _pageNum, pageSize: _pageSize, ...filters } = buildListQuery();
  return filters;
};

/** 拉取合同清单统计卡片数据（筛选条件与列表一致） */
const loadStat = async () => {
  try {
    const res = await getPlatformContractAgreementStat(buildStatQuery());
    const data = res?.data ?? (res as unknown as ContractAgreementStatVo);
    stat.value = {
      agreementCount: Number((data as ContractAgreementStatVo)?.agreementCount ?? 0),
      agreementAmount: Number((data as ContractAgreementStatVo)?.agreementAmount ?? 0)
    };
  } catch (err) {
    console.error('合同清单统计请求失败：', err);
    stat.value = { agreementCount: 0, agreementAmount: 0 };
  }
};

/** 拉取合同清单分页列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listPlatformContractAgreement(buildListQuery());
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

/** 查询：重置页码后刷新列表与统计 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
  loadStat();
};

/** 重置筛选条件并刷新 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
  loadStat();
};

const changePage = () => {
  loadTableData();
};

const formatAmount = (amount?: number) => {
  if (amount == null || Number.isNaN(Number(amount))) return '无';
  return `¥ ${Number(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// 有效期改由模板中 TimeRangeText 直接渲染（row.validStartTime / row.validEndTime），不再本地拼接


const getSignTypeLabel = (row: ContractAgreementListVo) => {
  return row.signTypeLabel || signTypeOptions.find((item) => item.value === String(row.signType ?? ''))?.label || row.signType || '无';
};

const isOffline = (row: ContractAgreementListVo) => String(row.signType) === CONTRACT_AGREEMENT_SIGN_TYPE.OFFLINE;

const isOnline = (row: ContractAgreementListVo) => String(row.signType) === CONTRACT_AGREEMENT_SIGN_TYPE.ONLINE;

const openDetail = (row: ContractAgreementListVo) => {
  if (row.id == null || row.id === '') {
    ElMessage.warning('未找到合同 ID');
    return;
  }
  router.push(`/dataTradeContractDetail/contractDetail/${row.id}`);
};

/** 跳转平台订单详情（走合同清单子路由，侧栏保持高亮合同清单） */
const openOrderDetail = (row: ContractAgreementListVo) => {
  if (row.orderId == null || row.orderId === '') {
    ElMessage.warning('未找到关联订单 ID');
    return;
  }
  router.push(`/dataTradeContractDetail/orderDetail/${row.orderId}`);
};

/** 跳转数字合约详情（走合同清单子路由，侧栏保持高亮合同清单） */
const openDigitalContractDetail = (row: ContractAgreementListVo) => {
  if (!row.digitalContractNo) {
    ElMessage.warning('未找到关联数字合约');
    return;
  }
  router.push(`/dataTradeContractDetail/digitalContractDetail/${encodeURIComponent(row.digitalContractNo)}`);
};

/** 执行合同导出并触发浏览器下载 */
const doExportAgreement = async (id: number | string, agreementNo: string, partyType: ContractAgreementPartyType) => {
  const res = await exportPlatformContractAgreement({ id, partyType });
  if (!blobValidate(res)) {
    const text = await (res as Blob).text();
    const rsp = JSON.parse(text);
    ElMessage.error(rsp?.msg || '导出失败');
    return false;
  }
  const partyLabel = partyType === CONTRACT_AGREEMENT_PARTY_TYPE.BUYER ? '买方' : '卖方';
  saveAs(new Blob([res]), `${agreementNo || String(id)}_${partyLabel}合同.pdf`);
  ElMessage.success('导出成功');
  return true;
};

/** 下载：线上直接调导出接口；线下弹出买卖方选择 */
const handleDownload = async (row: ContractAgreementListVo) => {
  if (row.id == null || row.id === '') {
    ElMessage.warning('未找到合同 ID');
    return;
  }

  if (isOnline(row)) {
    exportingRowId.value = row.id;
    try {
      await doExportAgreement(row.id, row.agreementNo || String(row.id), CONTRACT_AGREEMENT_PARTY_TYPE.SELLER);
    } catch (err) {
      console.error('导出合同失败:', err);
      ElMessage.error('导出合同失败');
    } finally {
      exportingRowId.value = null;
    }
    return;
  }

  openExportDialog(row);
};

/** 详情文件字段映射为导出预览入参 */
const toPreviewFile = (fileName?: string | null, fileUrl?: string, ossId?: string | number): ContractExportPreviewFile => ({
  fileName: fileName || '',
  fileUrl: fileUrl || '',
  ossId
});

const openExportDialog = (row: ContractAgreementListVo) => {
  if (row.id == null || row.id === '') {
    ElMessage.warning('未找到合同 ID');
    return;
  }
  exportTargetId.value = row.id;
  exportTargetNo.value = row.agreementNo || String(row.id);
  exportPartyType.value = CONTRACT_AGREEMENT_PARTY_TYPE.SELLER;
  exportSellerFile.value = {};
  exportBuyerFile.value = {};
  exportDialogVisible.value = true;
  const token = ++exportPreviewToken;
  exportPreviewLoading.value = true;
  getPlatformContractAgreementDetail(row.id)
    .then((res) => {
      if (token !== exportPreviewToken) return;
      const detail = res?.data;
      exportSellerFile.value = toPreviewFile(
        detail?.sellerAgreementOssIdFileName || detail?.sellerFileName,
        detail?.sellerAgreementOssIdFileUrl || detail?.sellerAgreementUrl,
        detail?.sellerAgreementOssId
      );
      exportBuyerFile.value = toPreviewFile(
        detail?.buyerAgreementOssIdFileName || detail?.buyerFileName,
        detail?.buyerAgreementOssIdFileUrl || detail?.buyerAgreementUrl,
        detail?.buyerAgreementOssId
      );
    })
    .catch((err) => {
      if (token !== exportPreviewToken) return;
      console.error('获取合同预览失败:', err);
    })
    .finally(() => {
      if (token === exportPreviewToken) exportPreviewLoading.value = false;
    });
};

const handleStartExport = async () => {
  if (exportTargetId.value === '' || exportTargetId.value == null) {
    ElMessage.error('合同 ID 不存在');
    return;
  }

  exporting.value = true;
  try {
    const ok = await doExportAgreement(exportTargetId.value, exportTargetNo.value, exportPartyType.value);
    if (ok) {
      exportDialogVisible.value = false;
    }
  } catch (err) {
    console.error('导出合同失败:', err);
    ElMessage.error('导出合同失败');
  } finally {
    exporting.value = false;
  }
};

onMounted(() => {
  loadTableData();
  loadStat();
});

onUnmounted(() => {
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>
<style lang="scss" scoped>
/* page-query-card-fix: 消除查询卡竖向滚动条（不改公共样式） */
:deep(.query-card.el-card),
.query-card.el-card {
  padding: 0 !important;
  height: auto !important;
  overflow: visible !important;
}

:deep(.query-card > .el-card__body) {
  overflow: visible !important;
}

/* 纯 div 查询容器：仅去掉 overflow-x 引发的竖向滚动条，保留全局 16px 内边距 */
div.query-card:not(.el-card) {
  overflow: visible !important;
}

/* el-card 去掉误加的根 padding 后，由 form 承担 16px 内边距 */
:deep(.query-card.el-card .query-form),
.query-card.el-card .query-form {
  padding: 16px;
  box-sizing: border-box;
  overflow: visible !important;
}

:deep(.query-card .el-form-item__label),
.query-card :deep(.el-form-item__label) {
  height: 34px !important;
  line-height: 34px !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.summary-bar {
  display: flex;
  gap: 32px;
  margin: 0 0 12px;
  padding: 12px 16px;
  background: #fff;
  border-radius: 4px;
  font-size: 14px;
  color: #606266;

  em {
    font-style: normal;
    font-weight: 600;
    color: #177fff;
  }
}

/* 单元格保持全局 flex 垂直居中；省略号做在链接自身，避免整列上下错位 */
.link-text {
  display: block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  color: #409eff;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
</style>
