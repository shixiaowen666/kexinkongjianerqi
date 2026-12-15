<!--
  标题：         detail.vue
  功能：         账单审核详情（支付凭证审批聚合详情）
  说明：         展示订单/使用方/数字合约/合同/账单支付凭证，并展示审核记录和服务费调整前后对比
  当前版本：     1.6
  创建信息：     Created by 姚磊 on 2026-08-05
  修改记录：
    - 2026-08-31：yaolei 产品标识、数字合约标识 点击跳转详情
    - 2026-09-01：yaolei 产品/合约跳转走所属菜单详情路由
    - 2026-10-22：凭证文件名去掉回形针小图标
    - 2026-11-09：yaolei 支付凭证改 FileViewer 预览（图片同产品描述 el-image）
    - 2026-11-09 沈鑫：使用有效期/合约有效期/合同有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），buildField 新增 range 渲染分支
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 handleBack） -->
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <template v-for="(section, sectionIndex) in detailSections" :key="section.title">
          <div class="section-title">{{ section.title }}</div>
          <div class="detail-section">
            <div class="info-panel">
              <div v-for="(row, rowIndex) in section.rows" :key="`${section.title}-${rowIndex}`" class="info-row">
                <el-tooltip
                  v-for="item in row"
                  :key="item.key"
                  effect="dark"
                  placement="top"
                  :content="item.tooltip"
                  :disabled="!item.tooltip || activeTooltipKey !== item.key"
                >
                  <div
                    class="info-item"
                    :class="{ 'info-item--top file-item': item.type === 'file', 'is-empty': !item.value }"
                    @mouseenter="handleInfoMouseEnter(item.key, $event)"
                    @mouseleave="hideInfoTooltip"
                  >
                    <span v-if="item.label" class="info-label">{{ item.label }}：</span>
                    <el-link v-if="item.type === 'link' && item.value" type="primary" :underline="false" class="info-link" @click="item.onClick?.()">
                      <span class="link-text">{{ item.value }}</span>
                    </el-link>
                    <el-link
                      v-else-if="item.type === 'file' && item.value"
                      type="primary"
                      :underline="false"
                      class="info-link"
                      @click="handleOpenFile(item.fileUrl, item.value)"
                    >
                      <span class="link-text">{{ item.value }}</span>
                    </el-link>
                    <!-- 有效期等时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
                    <span v-else-if="item.range" class="info-value">
                      <TimeRangeText :start="item.range.start" :end="item.range.end" placeholder="无" />
                    </span>
                    <span v-else class="info-value">{{ formatDetailCell(item.value) }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>
        </template>

        <!-- 固定详情上方已展示；下方按 type：付款凭证→凭证表+审批记录；服务费→调整对比 -->
        <template v-if="isVoucherType">
          <div class="section-title">账单支付凭证</div>
          <div class="detail-section voucher-section">
            <el-table :data="voucherTableRows" border class="voucher-table">
              <el-table-column label="所属账期" min-width="120" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ formatDetailCell(formatBillPeriod(row.billPeriod)) }}
                </template>
              </el-table-column>
              <el-table-column label="用量" min-width="100" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ formatDetailCell(formatUsage(row.totalUsage)) }}
                </template>
              </el-table-column>
              <el-table-column label="账期金额" min-width="220">
                <template #default="{ row }">
                  <el-tooltip
                    effect="dark"
                    placement="top"
                    :content="buildAmountFileTooltip(row.billAmount, row.buyerPaymentVoucherName)"
                    :disabled="!buildAmountFileTooltip(row.billAmount, row.buyerPaymentVoucherName) || activeTooltipKey !== 'billAmountFile'"
                  >
                    <div class="amount-file-cell" @mouseenter="handleInfoMouseEnter('billAmountFile', $event)" @mouseleave="hideInfoTooltip">
                      <span class="amount-text">{{ formatDetailCell(formatAmountText(row.billAmount)) }}</span>
                      <el-link
                        v-if="row.buyerPaymentVoucherName || row.buyerPaymentVoucherUrl"
                        type="primary"
                        :underline="false"
                        class="voucher-file-link"
                        @click="handleOpenFile(row.buyerPaymentVoucherUrl, row.buyerPaymentVoucherName)"
                      >
                        <span class="link-text">{{ row.buyerPaymentVoucherName || '账单支付凭证' }}</span>
                      </el-link>
                    </div>
                  </el-tooltip>
                </template>
              </el-table-column>
              <el-table-column label="提供方服务费" min-width="220">
                <template #default="{ row }">
                  <el-tooltip
                    effect="dark"
                    placement="top"
                    :content="buildAmountFileTooltip(row.sellerFeeAmount, row.sellerServiceFeeVoucherName)"
                    :disabled="!buildAmountFileTooltip(row.sellerFeeAmount, row.sellerServiceFeeVoucherName) || activeTooltipKey !== 'sellerFeeFile'"
                  >
                    <div class="amount-file-cell" @mouseenter="handleInfoMouseEnter('sellerFeeFile', $event)" @mouseleave="hideInfoTooltip">
                      <span class="amount-text">{{ formatDetailCell(formatAmountText(row.sellerFeeAmount)) }}</span>
                      <el-link
                        v-if="row.sellerServiceFeeVoucherName || row.sellerServiceFeeVoucherUrl"
                        type="primary"
                        :underline="false"
                        class="voucher-file-link"
                        @click="handleOpenFile(row.sellerServiceFeeVoucherUrl, row.sellerServiceFeeVoucherName)"
                      >
                        <span class="link-text">{{ row.sellerServiceFeeVoucherName || '服务费支付凭证' }}</span>
                      </el-link>
                    </div>
                  </el-tooltip>
                </template>
              </el-table-column>
              <el-table-column label="使用方服务费" min-width="220">
                <template #default="{ row }">
                  <el-tooltip
                    effect="dark"
                    placement="top"
                    :content="buildAmountFileTooltip(row.buyerFeeAmount, row.buyerServiceFeeVoucherName)"
                    :disabled="!buildAmountFileTooltip(row.buyerFeeAmount, row.buyerServiceFeeVoucherName) || activeTooltipKey !== 'buyerFeeFile'"
                  >
                    <div class="amount-file-cell" @mouseenter="handleInfoMouseEnter('buyerFeeFile', $event)" @mouseleave="hideInfoTooltip">
                      <span class="amount-text">{{ formatDetailCell(formatAmountText(row.buyerFeeAmount)) }}</span>
                      <el-link
                        v-if="row.buyerServiceFeeVoucherName || row.buyerServiceFeeVoucherUrl"
                        type="primary"
                        :underline="false"
                        class="voucher-file-link"
                        @click="handleOpenFile(row.buyerServiceFeeVoucherUrl, row.buyerServiceFeeVoucherName)"
                      >
                        <span class="link-text">{{ row.buyerServiceFeeVoucherName || '服务费支付凭证' }}</span>
                      </el-link>
                    </div>
                  </el-tooltip>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div class="audit-timeline-wrapper">
            <AuditTimeline :nodes="auditNodes" title="审核记录" />
          </div>
        </template>

        <FeeCompareSection v-else-if="isServiceFeeType" :fee-compare="detail.feeCompare" :bill-period="detail.billPeriod" />
      </div>
    </div>

    <div v-if="showAuditFooter" class="detail-page-footer">
      <el-button plain type="primary" :loading="submitting" @click="openRejectDialog">驳回</el-button>
      <el-button type="primary" :loading="submitting" @click="openPassDialog">通过</el-button>
    </div>
  </div>

  <el-dialog
    v-model="auditDialogVisible"
    :title="currentAuditType === 'reject' ? '审核驳回' : '审核通过'"
    width="560px"
    class="audit-dialog"
    append-to-body
    destroy-on-close
  >
    <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="68px" label-position="top">
      <el-form-item label="审核意见" prop="opinion">
        <el-input v-model="auditForm.opinion" type="textarea" :rows="5" placeholder="请输入审核意见" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer-center">
        <el-button plain type="primary" @click="auditDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitAudit">确认</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 图片：与产品描述一致的 el-image-viewer 预览；pdf/doc 等走 FileViewer -->
  <el-image-viewer v-if="imagePreviewVisible" :url-list="[imagePreviewUrl]" @close="imagePreviewVisible = false" />
  <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :show-download="true" />
</template>

<script lang="ts" setup name="DataTradeBillAuditDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { AuditTimeline, BackBar, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import { approveBillAudit, getBillAuditDetail, rejectBillAudit } from '@/api/dataManagement/billAudit';
import type { BillAuditDetailVo } from '@/api/dataManagement/billAudit/types';
import { flowHisTaskList } from '@/api/connector/auth';
import { useOrderDict } from '@/composables/useOrderDict';
import { getDictLabelByValue } from '@/utils/dict';
import FileViewer from '@/components/FileViewer/index.vue';
import FeeCompareSection from './components/FeeCompareSection.vue';

interface DetailFieldItem {
  key: string;
  label: string;
  value: string;
  tooltip: string;
  type?: 'text' | 'link' | 'file';
  fileUrl?: string;
  onClick?: () => void;
  /** 时间范围：命中时由公共组件 TimeRangeText 渲染（带时分秒 hover 显示完整时间） */
  range?: { start: string; end: string };
}

interface DetailSection {
  title: string;
  rows: DetailFieldItem[][];
}

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_task_status } = toRefs<any>(proxy?.useDict('wf_task_status'));
const { getDeliveryMethodText } = useOrderDict();

const loading = ref(false);
const detail = ref<BillAuditDetailVo>({});
const auditNodes = ref<ApprovalProgressNode[]>([]);
const activeTooltipKey = ref('');

/** 列表点「审核」带 mode=audit，展示底部驳回/通过 */
const isAuditMode = computed(() => route.query.mode === 'audit');

/** 审批类型：BILL_VOUCHER 付款凭证 / BILL_SERVICE_FEE 服务费调整 */
const auditType = computed(() => String(detail.value.type || route.query.type || ''));
const isServiceFeeType = computed(() => auditType.value === 'BILL_SERVICE_FEE');
const isVoucherType = computed(() => auditType.value === 'BILL_VOUCHER' || (!isServiceFeeType.value && !!detail.value.id));

/**
 * 底部驳回/通过：仅列表点「审核」(mode=audit) 时展示
 * 付款凭证 / 服务费调整共用，接口同 approve / reject
 */
const showAuditFooter = computed(() => isAuditMode.value);

const auditDialogVisible = ref(false);
const auditFormRef = ref<FormInstance>();
const auditForm = reactive({ opinion: '' });
const currentAuditType = ref<'pass' | 'reject'>('pass');
const submitting = ref(false);

const auditRules = computed<FormRules>(() => ({
  opinion: currentAuditType.value === 'reject' ? [{ required: true, message: '请输入审核意见', trigger: 'blur' }] : []
}));

const auditId = computed(() => String(route.params.id || ''));

const voucherTableRows = computed(() => {
  if (!detail.value || (!detail.value.billPeriod && detail.value.billAmount == null && detail.value.totalUsage == null)) {
    return [];
  }
  return [detail.value];
});

/** 空值占位文本（详情字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 详情文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 详情加载期间不展示「无」，避免接口请求时先看到空值占位 */
const formatDetailCell = (value?: string | number | null) => {
  if (loading.value) return '';
  return formatCell(value);
};

const displayText = (value?: string | number | null) => {
  if (value === undefined || value === null || value === '') return '';
  return String(value);
};

const formatDateOnly = (value?: string) => {
  if (!value) return '';
  return String(value).slice(0, 10);
};

const formatDateRange = (start?: string, end?: string) => {
  const s = formatDateOnly(start);
  const e = formatDateOnly(end);
  if (!s && !e) return '';
  if (s && e) return `${s} ~ ${e}`;
  return s || e;
};

const formatAmount = (amount?: number | string) => {
  if (amount === undefined || amount === null || amount === '') return '';
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

const formatAmountText = (amount?: number | string) => {
  const text = formatAmount(amount);
  return text ? `¥${text}` : '';
};

/** 账期展示：2026-07 → 2026年-7月；季度/半年/年原样补「年」 */
const formatBillPeriod = (period?: string) => {
  if (!period) return '';
  const monthMatch = /^(\d{4})-(\d{1,2})$/.exec(period);
  if (monthMatch) {
    return `${monthMatch[1]}年-${Number(monthMatch[2])}月`;
  }
  const quarterMatch = /^(\d{4})-Q([1-4])$/i.exec(period);
  if (quarterMatch) {
    return `${quarterMatch[1]}年Q${quarterMatch[2]}`;
  }
  const halfMatch = /^(\d{4})-H([12])$/i.exec(period);
  if (halfMatch) {
    return `${halfMatch[1]}年H${halfMatch[2]}`;
  }
  if (/^\d{4}$/.test(period)) {
    return `${period}年`;
  }
  return period;
};

const formatUsage = (usage?: number | string) => {
  if (usage === undefined || usage === null || usage === '') return '';
  return `${usage}次`;
};

/** 合同签订时间：buyerSignTime / sellerSignTime 取较晚者 */
const pickLaterSignTime = (buyerSignTime?: string, sellerSignTime?: string) => {
  const buyer = displayText(buyerSignTime);
  const seller = displayText(sellerSignTime);
  if (!buyer) return seller;
  if (!seller) return buyer;
  const buyerTs = Date.parse(buyer.replace(/-/g, '/'));
  const sellerTs = Date.parse(seller.replace(/-/g, '/'));
  if (Number.isNaN(buyerTs) && Number.isNaN(sellerTs)) return buyer;
  if (Number.isNaN(buyerTs)) return seller;
  if (Number.isNaN(sellerTs)) return buyer;
  return sellerTs >= buyerTs ? seller : buyer;
};

const buildField = (
  key: string,
  label: string,
  value: string,
  extra?: Partial<Pick<DetailFieldItem, 'type' | 'fileUrl' | 'onClick' | 'range'>>
): DetailFieldItem => ({
  key,
  label,
  value,
  tooltip: value ? `${label}：${value}` : '',
  type: extra?.type || 'text',
  fileUrl: extra?.fileUrl,
  onClick: extra?.onClick,
  range: extra?.range
});

const buildAmountFileTooltip = (amount?: number | string, fileName?: string) => {
  const amountText = formatAmountText(amount);
  const name = fileName || '';
  return [amountText, name].filter(Boolean).join(' ');
};

const detailSections = computed<DetailSection[]>(() => {
  const d = detail.value;
  return [
    {
      title: '订单基本信息',
      rows: [
        [
          buildField('orderNo', '订单编号', displayText(d.orderNo)),
          buildField('productName', '产品名称', displayText(d.productName)),
          buildField('productNo', '产品标识', displayText(d.productNo), {
            type: 'link',
            onClick: handleProductClick
          })
        ],
        [
          buildField('productIndustryName', '行业分类', displayText(d.productIndustryName)),
          buildField('deliveryMethod', '交付方式', getDeliveryMethodText(d.deliveryMethod) || ''),
          buildField('sellerCompanyName', '提供方名称', displayText(d.sellerCompanyName))
        ],
        [buildField('createTime', '创建时间', displayText(d.createTime))]
      ]
    },
    {
      title: '使用方信息',
      rows: [
        [
          buildField('buyerName', '使用方名称', displayText(d.buyerName)),
          buildField('industryCatName', '应用行业', displayText(d.industryCatName)),
          buildField('orderValid', '使用有效期', formatDateRange(d.orderValidStartTime, d.orderValidEndTime), {
            range: { start: d.orderValidStartTime ?? '', end: d.orderValidEndTime ?? '' }
          })
        ],
        [buildField('usage', '使用目的及方式', displayText(d.usage))]
      ]
    },
    {
      title: '数字合约信息',
      rows: [
        [
          buildField('contractName', '数字合约名称', displayText(d.contractName)),
          buildField('contractNo', '合约标识', displayText(d.contractNo), {
            type: 'link',
            onClick: handleContractClick
          }),
          buildField('contractSignTime', '合约签订时间', displayText(d.contractSignTime))
        ],
        [
          buildField('contractValid', '合约有效期', formatDateRange(d.contractValidStartTime, d.contractValidEndTime), {
            range: { start: d.contractValidStartTime ?? '', end: d.contractValidEndTime ?? '' }
          })
        ]
      ]
    },
    {
      title: '合同信息',
      rows: [
        [
          buildField('agreementName', '合同名称', displayText(d.agreementName)),
          buildField('agreementAmount', '合同金额', formatAmountText(d.agreementAmount)),
          buildField('paymentMethodLabel', '付款方式', displayText(d.paymentMethodLabel))
        ],
        [
          buildField('billingCycleLabel', '出账周期', displayText(d.billingCycleLabel)),
          buildField('agreementSignTime', '合同签订时间', pickLaterSignTime(d.buyerSignTime, d.sellerSignTime)),
          buildField('agreementValid', '合同有效期', formatDateRange(d.agreementValidStartTime, d.agreementValidEndTime), {
            range: { start: d.agreementValidStartTime ?? '', end: d.agreementValidEndTime ?? '' }
          })
        ],
        [
          buildField('sellerAgreement', '提供方合同', displayText(d.sellerFileName), {
            type: 'file',
            fileUrl: d.sellerAgreementUrl
          }),
          buildField('buyerAgreement', '使用方合同', displayText(d.buyerFileName), {
            type: 'file',
            fileUrl: d.buyerAgreementUrl
          })
        ]
      ]
    }
  ];
});

/** 仅溢出时展示 tooltip */
const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const root = event.currentTarget as HTMLElement | null;
  if (!root) return;
  const measureEl =
    (root.querySelector('.link-text') as HTMLElement | null) ||
    (root.querySelector('.info-value') as HTMLElement | null) ||
    (root.querySelector('.info-link') as HTMLElement | null) ||
    root;
  if (measureEl.scrollWidth > measureEl.clientWidth + 1) {
    activeTooltipKey.value = key;
    return;
  }
  // 金额+文件同行整体溢出
  if (root.classList.contains('amount-file-cell') && root.scrollWidth > root.clientWidth + 1) {
    activeTooltipKey.value = key;
    return;
  }
  activeTooltipKey.value = '';
};

const hideInfoTooltip = () => {
  activeTooltipKey.value = '';
};

const handleBack = () => {
  router.back();
};

/** 凭证/合同文件预览：图片走 el-image-viewer（同产品描述）；其他格式走 FileViewer */
const IMAGE_FILE_REG = /\.(jpg|jpeg|png|gif|bmp|webp|svg)(\?|#|$)/i;
const imagePreviewVisible = ref(false);
const imagePreviewUrl = ref('');
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');

const isImageFile = (url?: string, fileName?: string) => IMAGE_FILE_REG.test(fileName || '') || IMAGE_FILE_REG.test(url || '');

const handleOpenFile = (url?: string, fileName?: string) => {
  if (!url) {
    ElMessage.warning('暂无文件地址');
    return;
  }
  if (isImageFile(url, fileName)) {
    imagePreviewUrl.value = url;
    imagePreviewVisible.value = true;
    return;
  }
  previewFileUrl.value = url;
  previewFileName.value = fileName || '文件预览';
  previewVisible.value = true;
};

/** 产品标识 → 数据产品详情（高亮数据产品） */
const handleProductClick = () => {
  if (detail.value.productId == null || detail.value.productId === '') {
    ElMessage.warning('暂无产品详情');
    return;
  }
  router.push(`/dataProductDetail/detail/${detail.value.productId}`);
};

/** 合约标识 → 数字合约详情（高亮订单管理） */
const handleContractClick = () => {
  const contractNo = detail.value.contractNo;
  if (!contractNo) {
    ElMessage.warning('暂无数字合约详情');
    return;
  }
  router.push(`/traOrderManage/digitalContractDetail/${contractNo}`);
};

const getFlowTaskList = (data: Record<string, any> = {}) => {
  return data.list || data.records || data.key?.list || data.key?.records || [];
};

/** 流程历史 → AuditTimeline 节点 */
const mapFlowTaskToAuditNode = (item: Record<string, any>, index: number): ApprovalProgressNode => {
  const statusText = getDictLabelByValue(wf_task_status.value || [], item.flowStatus, '') || item.flowStatusName || item.flowStatus || '';
  const isStart = item.nodeName === '创建人发起' || String(item.flowStatus || '').toLowerCase() === 'start';
  return {
    nodeCode: String(item.id || item.taskId || index),
    nodeName: item.nodeName || '',
    status: item.flowStatus || '',
    statusText,
    finishTime: item.createTime || item.finishTime || '',
    approverText: isStart ? item.approveName || item.nodeName || '' : item.nodeName || item.approveName || '',
    message: item.message || null
  };
};

/** 审批历史：businessId 取详情返回的 id */
const loadFlowHistory = async (businessId?: number | string) => {
  if (businessId == null || businessId === '') {
    auditNodes.value = [];
    return;
  }
  try {
    const res = await flowHisTaskList(businessId);
    const payload = (res as any)?.data ?? res ?? {};
    auditNodes.value = getFlowTaskList(payload).map(mapFlowTaskToAuditNode);
  } catch {
    auditNodes.value = [];
  }
};

const loadDetail = async () => {
  if (!auditId.value) {
    ElMessage.warning('缺少审批单ID');
    return;
  }
  loading.value = true;
  auditNodes.value = [];
  try {
    const res = await getBillAuditDetail(auditId.value);
    detail.value = (res as any)?.data ?? res ?? {};
    // 付款凭证审核：拉取审批记录；服务费调整审核展示 feeCompare
    if (String(detail.value.type || '') !== 'BILL_SERVICE_FEE') {
      await loadFlowHistory(detail.value.id);
    }
  } catch {
    detail.value = {};
    auditNodes.value = [];
  } finally {
    loading.value = false;
  }
};

const openPassDialog = () => {
  currentAuditType.value = 'pass';
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

const openRejectDialog = () => {
  currentAuditType.value = 'reject';
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

/** 通过/驳回：auditId=详情 id，taskId=currentTaskId */
const submitAudit = async () => {
  const valid = await auditFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  const id = detail.value.id ?? auditId.value;
  if (id == null || id === '') {
    ElMessage.warning('缺少审批单ID');
    return;
  }
  if (detail.value.currentTaskId == null || detail.value.currentTaskId === '') {
    ElMessage.warning('缺少待办任务ID');
    return;
  }

  submitting.value = true;
  try {
    const payload = {
      auditId: id,
      taskId: detail.value.currentTaskId,
      message: auditForm.opinion || undefined
    };
    if (currentAuditType.value === 'pass') {
      await approveBillAudit(payload);
      ElMessage.success('审核通过提交成功');
    } else {
      await rejectBillAudit(payload);
      ElMessage.success('驳回操作提交成功');
    }
    auditDialogVisible.value = false;
    handleBack();
  } catch {
    // 错误由拦截器统一处理
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  loadDetail();
});
</script>

<style scoped lang="scss">
.detail-page-body {
  .info-row :deep(.el-tooltip__trigger) {
    min-width: 0;
  }

  .info-item.is-empty .info-label:empty {
    display: none;
  }

  .info-value {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .info-link {
    min-width: 0;
    flex: 1;
    max-width: 100%;
    overflow: hidden;
    font-size: 14px;
    justify-content: flex-start;

    :deep(.el-link__inner) {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
    }

    .link-text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  // 与详情 info-panel 一致，避免表格紧贴 section-title、贴边
  .voucher-section {
    padding: 24px 16px 32px;
    box-sizing: border-box;
  }

  .voucher-table {
    width: 100%;

    :deep(.el-table__header-wrapper th) {
      background: #f5f8ff;
      color: #303133;
      font-weight: 600;
    }
  }

  .amount-file-cell {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
  }

  .amount-text {
    flex-shrink: 0;
    font-size: 14px;
    color: #303133;
  }

  .voucher-file-link {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    font-size: 13px;

    :deep(.el-link__inner) {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
    }

    .link-text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .audit-timeline-wrapper {
    margin-top: 18px;
    margin-bottom: 24px;
  }
}

.dialog-footer-center {
  display: flex;
  justify-content: center;
  gap: 16px;
}
</style>
