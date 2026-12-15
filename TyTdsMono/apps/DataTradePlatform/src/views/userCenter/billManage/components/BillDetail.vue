<!--
  标题：         BillDetail.vue
  功能：         账单明细页（
  当前版本：     1.3
  开发信息：     Created by  姚磊 on 2026-07-28,29 接口联调
  修改记录：
    -  2026-10-22：详情「数据产品」改为「产品名称」
  修改人：       沈鑫
    -  2026-11-09：分页器固定底部改造：detail-page-body 改纵向 flex，基本信息描述区不参与滚动，用量明细表格 flex:1 内部滚动（height=100%），分页常驻表格底部
  修改人：       yaolei
    -  2026-12-01：基本信息新增「付款方式」（paymentMethodLabel），置于「账期金额」前
-->
<template>
  <div v-loading="summaryLoading || detailLoading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <div class="section-title">基本信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">账期：</span>
                <span class="info-value">{{ formatBasicCell(basicInfo.billPeriod) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品名称：</span>
                <span class="info-value">{{ formatBasicCell(basicInfo.productName) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">提供方：</span>
                <span class="info-value">{{ formatBasicCell(basicInfo.providerName) }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">数字合约标识：</span>
                <span class="info-value">{{ formatBasicCell(basicInfo.contractNo) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">账期用量：</span>
                <span class="info-value">{{ formatBasicCell(basicInfo.totalUsage) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">付款方式：</span>
                <span class="info-value">{{ formatBasicCell(basicInfo.paymentMethodLabel) }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">账期金额：</span>
                <span class="info-value" :class="{ amount: basicInfo.billAmount != null && basicInfo.billAmount !== '' }">
                  {{ formatAmountCell(basicInfo.billAmount) }}
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">状态：</span>
                <span class="info-value">{{ formatBasicCell(basicInfo.paymentStatusDesc) }}</span>
              </div>
              <div class="info-item info-item--top">
                <span class="info-label">账单支付凭证：</span>
                <span class="info-value">
                  <el-link v-if="basicInfo.buyerPaymentVoucherName" type="primary" :underline="false" @click="handleVoucherClick">
                    {{ basicInfo.buyerPaymentVoucherName }}
                  </el-link>
                  <template v-else-if="!summaryLoading">{{ EMPTY_PLACEHOLDER }}</template>
                </span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item info-item--top">
                <span class="info-label">服务费支付凭证：</span>
                <span class="info-value">
                  <el-link v-if="basicInfo.buyerServiceFeeVoucherName" type="primary" :underline="false" @click="handleServiceVoucherClick">
                    {{ basicInfo.buyerServiceFeeVoucherName }}
                  </el-link>
                  <template v-else-if="!summaryLoading">{{ EMPTY_PLACEHOLDER }}</template>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="section-title">详细信息</div>
        <div class="detail-section bill-usage-section">
          <div class="filter-row">
            <el-date-picker
              v-model="executeDate"
              type="date"
              placeholder="选择日期"
              value-format="YYYY-MM-DD"
              clearable
              class="date-picker"
              @change="handleDateChange"
            />
          </div>
          <el-table :data="usageRows" row-key="id">
            <el-table-column prop="id" label="调用ID" min-width="160" show-overflow-tooltip />
            <el-table-column prop="executeTime" label="调用时间" min-width="200" show-overflow-tooltip />
            <el-table-column prop="usage" label="用量" min-width="120" show-overflow-tooltip />
            <el-table-column v-if="showPriceColumns" prop="unitPrice" label="单价" min-width="120" show-overflow-tooltip />
            <el-table-column v-if="showPriceColumns" prop="subtotal" label="小计" min-width="120" show-overflow-tooltip />
          </el-table>
          <pagination v-show="detailTotal > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="detailTotal" @pagination="loadDetailList" />
        </div>
      </div>
    </div>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :show-download="true" />
  </div>
</template>

<script setup lang="ts" name="BuyerBillManageDetail">
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { getBillSummary, getBillUsageDetailList } from '@/api/dataManagement/billManage';
import type { BillSummaryVo, BillUsageDetailVo } from '@/api/dataManagement/billManage/types';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar } from '@trustspace/components';

const route = useRoute();
const router = useRouter();

const orderId = computed(() => String(route.query.orderId || ''));
const billPeriod = computed(() => String(route.query.billPeriod || ''));

/** 按天筛选，格式 YYYY-MM-DD */
const executeDate = ref('');
const summaryLoading = ref(false);
const detailLoading = ref(false);
const basicInfo = ref<BillSummaryVo>({});
const usageRows = ref<BillUsageDetailVo[]>([]);
const detailTotal = ref(0);
const pageNum = ref(1);
const pageSize = ref(20);

/** 按量计费(2)等展示单价/小计；预付款(1)隐藏 */
const showPriceColumns = computed(() => String(basicInfo.value.paymentMethod ?? '') !== '1');

/** 凭证 PDF 预览（FileViewer，仅用 URL） */
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');

/** 空值占位文本（详情字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 详情文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 基本信息加载期间不展示「无」，避免接口请求时先看到空值占位 */
const formatBasicCell = (value?: string | number | null) => {
  if (summaryLoading.value) return '';
  return formatCell(value);
};

/** 金额展示：带 ¥ 前缀 + 千分位两位小数（与上传支付凭证弹窗一致），空值展示「无」 */
const formatAmountCell = (value?: string | number | null) => {
  if (summaryLoading.value) return '';
  if (value === undefined || value === null || String(value).trim() === '') return EMPTY_PLACEHOLDER;
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `¥ ${num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const openFilePreview = (fileUrl?: string, fileName?: string) => {
  if (!fileUrl) {
    ElMessage.warning('凭证文件不存在');
    return;
  }
  previewFileUrl.value = fileUrl;
  previewFileName.value = fileName || '凭证预览.pdf';
  previewVisible.value = true;
};

/** 账单支付凭证：展示 buyerPaymentVoucherName，预览 buyerPaymentVoucherUrl */
const handleVoucherClick = () => {
  openFilePreview(basicInfo.value.buyerPaymentVoucherUrl, basicInfo.value.buyerPaymentVoucherName);
};

/** 服务费支付凭证：展示 buyerServiceFeeVoucherName，预览 buyerServiceFeeVoucherUrl */
const handleServiceVoucherClick = () => {
  openFilePreview(basicInfo.value.buyerServiceFeeVoucherUrl, basicInfo.value.buyerServiceFeeVoucherName);
};

const loadSummary = async () => {
  if (!orderId.value || !billPeriod.value) {
    basicInfo.value = {};
    return;
  }
  summaryLoading.value = true;
  try {
    const res = await getBillSummary(
      {
        orderId: orderId.value,
        billPeriod: billPeriod.value
      },
      'BuyerUser'
    );
    basicInfo.value = res.data ?? {};
  } catch {
    basicInfo.value = {};
  } finally {
    summaryLoading.value = false;
  }
};

const loadDetailList = async () => {
  if (!orderId.value || !billPeriod.value) {
    usageRows.value = [];
    detailTotal.value = 0;
    return;
  }
  detailLoading.value = true;
  try {
    const res = await getBillUsageDetailList(
      {
        orderId: orderId.value,
        billPeriod: billPeriod.value,
        executeDate: executeDate.value || undefined,
        pageNum: pageNum.value,
        pageSize: pageSize.value
      },
      'BuyerUser'
    );
    usageRows.value = res.rows ?? [];
    detailTotal.value = res.total ?? 0;
  } catch {
    usageRows.value = [];
    detailTotal.value = 0;
  } finally {
    detailLoading.value = false;
  }
};

const handleDateChange = () => {
  pageNum.value = 1;
  loadDetailList();
};

const handleBack = () => {
  router.back();
};

watch(
  [orderId, billPeriod],
  () => {
    executeDate.value = '';
    pageNum.value = 1;
    loadSummary();
    loadDetailList();
  },
  { immediate: true }
);
</script>

<style scoped lang="scss">
.bill-usage-section {
  .filter-row {
    margin-bottom: 16px;
  }
}

.date-picker {
  width: 220px;
}
</style>
