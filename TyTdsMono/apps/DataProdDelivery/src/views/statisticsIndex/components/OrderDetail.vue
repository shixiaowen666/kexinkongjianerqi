<!--
  标题：        OrderDetail.vue
  功能：        交付订单详情展示
  数据来源：    通过路由参数 id 请求 /data-delivery/traderOrder/{orderId}
  审核规则：    mode=audit 时显示底部审核操作；auditType=VOUCHER 时显示审批记录和普通支付凭证；
                auditType=CONTRACT/VOUCHER 时显示合同信息，体验订单除外。
  身份规则：    userInfo.userId=buyerId 时为买方（使用方）；userInfo.identityId=sellerCompanyNo 时为卖方（提供方）；
                未匹配或缓存无效时按平台方展示。买卖双方只看本方服务费，标题统一简化为“服务费”，平台方同时看双方数据。
  订单规则：    orderType=2 为体验订单：基本信息保留订单金额、隐藏双方服务费，隐藏数字合约、合同和账单支付凭证，
                普通支付凭证仅显示订单支付凭证。
  付款规则：    paymentMethod=1 为全款，非审核详情显示普通支付凭证；paymentMethod=2/3 为预付款/按量计费，
                基本信息隐藏订单金额和双方服务费，有账单数据且非体验订单时显示账单支付凭证。
  凭证规则：    普通订单的支付凭证按身份显示本方服务费凭证并保留订单支付凭证；平台方显示双方服务费凭证和订单支付凭证。
                账单支付凭证中买方看使用方服务费、卖方看提供方服务费，平台方看双方服务费。
  当前版本：    1.7
  开发信息：    Created by anran 2026-08-29
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：合约/合同有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），DetailItem 新增 range 渲染分支
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回栏：公共 BackBar 统一样式 -->
      <BackBar @click="goBack" />
      <template v-for="(section, sectionIndex) in detailSections" :key="section.title">
        <div class="detail-section basic-section">
          <div class="section-title" :class="{ 'section-title-gap': sectionIndex > 0 }">{{ section.title }}</div>
          <div class="info-panel">
            <div class="info-row">
              <el-tooltip
                v-for="item in section.items"
                :key="item.key"
                effect="dark"
                placement="top-start"
                :content="`${item.label}：${item.value}`"
                :visible="activeInfoTooltip === item.key"
                popper-class="order-detail-tooltip"
              >
                <div
                  class="info-item"
                  :class="{ 'file-item': item.fileSource, 'wide-item': item.wide }"
                  @mouseenter="handleInfoMouseEnter(item.key, $event)"
                  @mouseleave="hideInfoTooltip"
                >
                  <span class="info-label">{{ item.label }}：</span>
                  <el-link
                    v-if="item.fileSource && item.value !== '无'"
                    class="info-link"
                    type="primary"
                    :underline="false"
                    @click="downloadFile(item.fileSource, item.value)"
                  >
                    <el-icon>
                      <Paperclip />
                    </el-icon>
                    <span class="link-text">{{ item.value }}</span>
                  </el-link>
                  <!-- 有效期等时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
                  <TimeRangeText v-else-if="item.range" class="info-value" :start="item.range.start" :end="item.range.end" placeholder="无" />
                  <strong v-else-if="item.strong" class="info-value">{{ item.value }}</strong>
                  <span v-else class="info-value">{{ item.value }}</span>
                </div>
              </el-tooltip>
            </div>
          </div>
        </div>
      </template>

      <template v-if="showAuditRecords">
        <div class="section-title section-title-gap">审批记录</div>
        <div class="detail-section record-section">
          <div v-if="detail?.workflowList?.length" class="timeline-panel">
            <div v-for="(record, index) in detail.workflowList" :key="record.id ?? index" class="timeline-item" :class="{ active: index === 0 }">
              <div class="timeline-axis">
                <span class="timeline-dot"></span>
                <span v-if="index !== detail.workflowList.length - 1" class="timeline-line"></span>
              </div>
              <div class="timeline-content">
                <div class="record-time" :class="{ 'record-time-primary': index === 0 }">{{ record.createTime ?? '无' }}</div>
                <div class="record-card">
                  <div class="record-title">{{ record.statusName ?? '无' }}</div>
                  <div class="record-operator">{{ record.operatorName ?? '无' }}</div>
                  <div v-if="record.remark" class="record-message">审批意见：{{ record.remark }}</div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="empty-record">暂无审批记录</div>
        </div>
      </template>

      <!-- 账单支付凭证区块（仅预付款/按量计费订单显示） -->
      <template v-if="showBillPaymentVouchers">
        <div class="section-title section-title-gap">账单支付凭证</div>
        <div class="detail-section bill-voucher-section">
          <el-table :data="detail?.billPaymentVoucherList ?? []" border stripe class="bill-voucher-table">
            <el-table-column label="所属账期" prop="billPeriodLabel" min-width="80">
              <template #default="{ row }">
                {{ row.billPeriodLabel ?? '无' }}
              </template>
            </el-table-column>
            <el-table-column label="用量" prop="usageText" min-width="80">
              <template #default="{ row }">
                {{ row.usageText ?? '无' }}
              </template>
            </el-table-column>
            <el-table-column label="账单金额" prop="billAmount" min-width="220">
              <template #default="{ row }">
                <div class="voucher-cell">
                  <span class="voucher-amount">{{ formatAmount(row.billAmount) }}</span>
                  <el-link
                    v-if="(row.buyerPaymentVoucherOssId || row.buyerPaymentVoucherUrl) && row.buyerPaymentVoucherName"
                    type="primary"
                    :underline="false"
                    @click="downloadFile(row.buyerPaymentVoucherOssId ?? row.buyerPaymentVoucherUrl, row.buyerPaymentVoucherName)"
                  >
                    <el-icon><Paperclip /></el-icon>
                    {{ row.buyerPaymentVoucherName }}
                  </el-link>
                </div>
              </template>
            </el-table-column>
            <el-table-column
              v-if="accountIdentity !== '买方'"
              :label="accountIdentity === '卖方' ? '服务费' : '提供方服务费'"
              prop="sellerFeeAmount"
              min-width="220"
            >
              <template #default="{ row }">
                <div class="voucher-cell">
                  <span class="voucher-amount">{{ formatAmount(row.sellerFeeAmount) }}</span>
                  <el-link
                    v-if="(row.sellerServiceFeeVoucherOssId || row.sellerServiceFeeVoucherUrl) && row.sellerServiceFeeVoucherName"
                    type="primary"
                    :underline="false"
                    @click="downloadFile(row.sellerServiceFeeVoucherOssId ?? row.sellerServiceFeeVoucherUrl, row.sellerServiceFeeVoucherName)"
                  >
                    <el-icon><Paperclip /></el-icon>
                    {{ row.sellerServiceFeeVoucherName }}
                  </el-link>
                </div>
              </template>
            </el-table-column>
            <el-table-column
              v-if="accountIdentity !== '卖方'"
              :label="accountIdentity === '买方' ? '服务费' : '使用方服务费'"
              prop="buyerFeeAmount"
              min-width="220"
            >
              <template #default="{ row }">
                <div class="voucher-cell">
                  <span class="voucher-amount">{{ formatAmount(row.buyerFeeAmount) }}</span>
                  <el-link
                    v-if="(row.buyerServiceFeeVoucherOssId || row.buyerServiceFeeVoucherUrl) && row.buyerServiceFeeVoucherName"
                    type="primary"
                    :underline="false"
                    @click="downloadFile(row.buyerServiceFeeVoucherOssId ?? row.buyerServiceFeeVoucherUrl, row.buyerServiceFeeVoucherName)"
                  >
                    <el-icon><Paperclip /></el-icon>
                    {{ row.buyerServiceFeeVoucherName }}
                  </el-link>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </template>
    </div>

    <div v-if="isAuditMode" class="detail-page-footer">
      <el-button plain type="primary" @click="openAuditDialog('reject')">驳回</el-button>
      <el-button type="primary" @click="openAuditDialog('approve')">通过</el-button>
    </div>

    <el-dialog v-model="auditDialog.visible" title="审批" width="560px" class="audit-dialog" append-to-body destroy-on-close>
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="68px" label-position="top">
        <el-form-item label="审批意见" prop="auditOpinion">
          <el-input v-model="auditForm.auditOpinion" type="textarea" :rows="5" placeholder="请输入审批意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button plain type="primary" @click="auditDialog.visible = false">取消</el-button>
          <el-button type="primary" :loading="loading" @click="submitAudit">确认</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 文件预览弹窗 -->
    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :oss-id="previewOssId" :file-name="previewFileName" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="DataTradeOrderDetail">
import { computed, reactive, ref, onMounted } from 'vue';
import { BackBar } from '@trustspace/components';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { Paperclip } from '@element-plus/icons-vue';
import { getDeliveryOrderDetail } from '@/api/deliveryOrder';
import type { DeliveryOrderDetailVO } from '@/api/deliveryOrder/types';
import { useOrderDict } from '@/composables/useOrderDict';
import FileViewer from '@/components/FileViewer/index.vue';
import { TimeRangeText } from '@trustspace/components';

/** 当前详情路由，提供订单 id、审核模式和审核类型。 */
const route = useRoute();
/** 页面导航实例，用于返回列表。 */
const router = useRouter();
/** 页面级加载状态，详情请求和审核操作共用。 */
const loading = ref(false);
/** 为异步任务统一维护页面级加载状态。 */
const withLoading = async <T,>(task: () => Promise<T>) => {
  loading.value = true;
  try {
    return await task();
  } finally {
    loading.value = false;
  }
};
/** 订单相关字典格式化方法。 */
const { getDeliveryMethodText, getOrderTypeText, getPaymentMethodText, getBillingCycleText } = useOrderDict();

/** 文件预览弹窗及当前文件来源。URL 与 OSS ID 互斥使用。 */
const previewVisible = ref(false);
const previewFileUrl = ref<string>('');
const previewOssId = ref<string | number>('');
const previewFileName = ref('');

/** 审核弹窗动作。 */
type AuditAction = 'approve' | 'reject';
/** 页面展示身份：买方即使用方，卖方即提供方。 */
type AccountIdentity = '买方' | '卖方' | '平台方';

/** localStorage 中参与订单身份匹配的用户字段。 */
interface StoredUserInfo {
  userId?: string | number;
  identityId?: string | number;
}

/** 通用详情字段配置，模板据此统一渲染文本和附件。 */
interface DetailItem {
  key: string;
  label: string;
  value: string;
  fileSource?: string | number | null;
  strong?: boolean;
  wide?: boolean;
  /** 时间范围：命中时由公共组件 TimeRangeText 渲染（带时分秒 hover 显示完整时间） */
  range?: { start: string; end: string };
}
/** 页面详情区块配置。 */
interface DetailSection {
  title: string;
  items: DetailItem[];
}

/** 订单详情接口原始数据；页面不创建业务别名字段。 */
const detail = reactive<Partial<DeliveryOrderDetailVO>>({});
/** 根据路由 auditBillId 定位当前待审核单据。 */
const currentAuditBill = computed(() => {
  const auditBillId = String(route.query.auditBillId ?? '');
  if (!auditBillId) return undefined;
  return detail.auditBills?.find((bill) => String(bill.id) === auditBillId);
});
/** 当前因文本溢出而显示 Tooltip 的详情字段 key。 */
const activeInfoTooltip = ref('');
/** 审核表单实例。 */
const auditFormRef = ref<FormInstance>();
/** 审核弹窗可见状态与当前动作。 */
const auditDialog = reactive({
  visible: false,
  action: 'approve' as AuditAction
});
/** 审核表单数据。 */
const auditForm = reactive({
  auditOpinion: ''
});

/** 路由进入审核模式时显示底部审核操作。 */
const isAuditMode = computed(() => route.query.mode === 'audit');
/** 当前审核类型，约定值为 CONTRACT 或 VOUCHER。 */
const currentAuditType = computed(() => String(route.query.auditType || ''));
/** 仅凭证审核展示审批记录。 */
const showAuditRecords = computed(() => currentAuditType.value === 'VOUCHER');

/**
 * 根据登录缓存和订单双方标识计算当前账号身份。
 * 缓存缺失、格式错误或双方均未匹配时按平台方展示完整数据。
 */
const accountIdentity = computed<AccountIdentity>(() => {
  const storedUserInfo = localStorage.getItem('userInfo');
  if (!storedUserInfo) return '平台方';

  try {
    const userInfo = JSON.parse(storedUserInfo) as StoredUserInfo;
    return getAccountIdentity(userInfo, detail.buyerId, detail.sellerCompanyNo);
  } catch {
    return '平台方';
  }
});

/** 预付款（2）与按量计费（3）订单使用相同的金额及账单展示规则。 */
const isPrepaidOrMeteredOrder = computed(() => {
  const paymentMethod = detail.traderOrderAgreementVo?.paymentMethod;
  return paymentMethod === '2' || paymentMethod === '3';
});

/** 体验订单（orderType=2）使用精简详情区块。 */
const isExperienceOrder = computed(() => String(detail.orderType) === '2');

/** 非体验的预付款/按量计费订单在存在账单数据时展示账单支付凭证。 */
const showBillPaymentVouchers = computed(() => {
  return !isExperienceOrder.value && isPrepaidOrMeteredOrder.value && Boolean(detail.billPaymentVoucherList?.length);
});

/** 驳回必须填写审批意见，通过时审批意见可选。 */
const auditRules = computed<FormRules>(() => {
  if (auditDialog.action === 'reject') {
    return {
      auditOpinion: [{ required: true, message: '请输入审批意见', trigger: 'blur' }]
    };
  }
  return {
    auditOpinion: []
  };
});

/** 将接口金额统一格式化为带人民币符号的文案，接口未返回时显示「无」。 */
const formatAmount = (value?: number | string | null) => {
  if (value === undefined || value === null || value === '') return '无';
  const amount = typeof value === 'number' ? value.toLocaleString('zh-CN') : value;
  return `¥${amount}`;
};

/** 拼接有效期起止时间；任一端为空时只展示已有值。 */
const formatPeriod = (start?: string, end?: string) => {
  return [start, end].filter(Boolean).join('—') || '无';
};

/** 将可空文本统一转换为页面展示文案，接口未返回时显示「无」。 */
const formatText = (value?: string | number | null) => String(value ?? '无');

/** 优先读取凭证文件名，兼容接口返回的原始文件名。 */
const getVoucherFileName = (file?: { fileName?: string | null; originalName?: string | null } | null) => {
  return formatText(file?.fileName ?? file?.originalName);
};

/**
 * 根据订单类型、付款方式、审核模式和账号身份组装详情区块。
 * 页面只读取接口真实字段，不创建别名字段或跨业务字段补值。
 */
const detailSections = computed<DetailSection[]>(() => {
  if (!detail.orderId) return [];
  const data = detail;

  const contract = data.traderOrderContractVo;
  const agreement = data.traderOrderAgreementVo;
  const basicItems: DetailItem[] = [
    { key: 'orderNo', label: '订单编号', value: formatText(data.orderNo) },
    { key: 'productName', label: '产品名称', value: formatText(data.productName) },
    { key: 'productNo', label: '产品标识', value: formatText(data.productNo) },
    { key: 'industryCatName', label: '行业分类', value: formatText(data.industryCatName) },
    { key: 'deliveryMethod', label: '交付方式', value: getDeliveryMethodText(data.deliveryMethod) },
    { key: 'orderType', label: '订单类型', value: getOrderTypeText(data.orderType) },
    { key: 'sellerCompanyName', label: '提供方名称', value: formatText(data.sellerCompanyName) },
    { key: 'totalAmount', label: '订单金额', value: formatAmount(data.totalAmount), strong: true },
    {
      key: 'sellerFeeAmount',
      label: accountIdentity.value === '平台方' ? '提供方服务费金额' : '服务费金额',
      value: formatAmount(data.sellerFeeAmount),
      strong: true
    },
    {
      key: 'buyerFeeAmount',
      label: accountIdentity.value === '平台方' ? '使用方服务费金额' : '服务费金额',
      value: formatAmount(data.buyerFeeAmount),
      strong: true
    },
    { key: 'createTime', label: '创建时间', value: formatText(data.createTime) }
  ];
  const prepaidOrMeteredHiddenBasicItemKeys = new Set(['totalAmount', 'sellerFeeAmount', 'buyerFeeAmount']);
  const experienceHiddenBasicItemKeys = new Set(['sellerFeeAmount', 'buyerFeeAmount']);
  // 买方只看使用方服务费，卖方只看提供方服务费；平台方不按身份过滤。
  const identityHiddenBasicItemKeys = new Set(
    accountIdentity.value === '买方' ? ['sellerFeeAmount'] : accountIdentity.value === '卖方' ? ['buyerFeeAmount'] : []
  );
  // 先执行订单类型的金额规则，再执行身份规则，避免被订单类型隐藏的金额重新出现。
  const orderTypeBasicItems = isExperienceOrder.value
    ? basicItems.filter((item) => !experienceHiddenBasicItemKeys.has(item.key))
    : isPrepaidOrMeteredOrder.value
      ? basicItems.filter((item) => !prepaidOrMeteredHiddenBasicItemKeys.has(item.key))
      : basicItems;
  const sections: DetailSection[] = [
    {
      title: '订单基本信息',
      items: orderTypeBasicItems.filter((item) => !identityHiddenBasicItemKeys.has(item.key))
    },
    {
      title: '使用方信息',
      items: [
        { key: 'buyerName', label: '使用方名称', value: formatText(data.buyerName) },
        { key: 'industryCatName', label: '应用行业', value: formatText(data.industryCatName) },
        // { key: 'usageValidPeriod', label: '使用有效期', value: formatPeriod(data.validStartTime, data.validEndTime) },
        { key: 'usage', label: '使用目的及方式', value: formatText(data.usage) }
      ]
    }
  ];

  // 体验订单不展示数字合约信息。
  if (!isExperienceOrder.value) {
    sections.push({
      title: '数字合约信息',
      items: [
        { key: 'traderOrderContractVo.contractName', label: '数字合约名称', value: formatText(contract?.contractName) },
        { key: 'traderOrderContractVo.contractNo', label: '合约标识', value: formatText(contract?.contractNo) },
        { key: 'traderOrderContractVo.signTime', label: '合约签订时间', value: formatText(contract?.signTime) },
        {
          key: 'traderOrderContractVo.validPeriod',
          label: '合约有效期',
          value: formatPeriod(contract?.validStartTime, contract?.validEndTime),
          range: { start: contract?.validStartTime ?? '', end: contract?.validEndTime ?? '' }
        }
      ]
    });
  }

  // 普通详情展示合同；审核详情仅合同审核或凭证审核展示合同；体验订单始终隐藏。
  if (!isExperienceOrder.value && (currentAuditType.value === 'CONTRACT' || currentAuditType.value === 'VOUCHER' || !isAuditMode.value)) {
    sections.push({
      title: '合同信息',
      items: [
        { key: 'traderOrderAgreementVo.agreementName', label: '合同名称', value: formatText(agreement?.agreementName) },
        { key: 'traderOrderAgreementVo.agreementAmount', label: '合同金额', value: formatAmount(agreement?.agreementAmount), strong: true },
        { key: 'traderOrderAgreementVo.paymentMethod', label: '付款方式', value: getPaymentMethodText(agreement?.paymentMethod) },
        ...(isPrepaidOrMeteredOrder.value
          ? [{ key: 'traderOrderAgreementVo.billingCycle', label: '出账周期', value: getBillingCycleText(agreement?.billingCycle) }]
          : []),
        {
          key: 'traderOrderAgreementVo.signTime',
          label: '合同签订时间',
          value: formatText(agreement?.sellerSignTime ?? agreement?.buyerSignTime)
        },
        {
          key: 'traderOrderAgreementVo.validPeriod',
          label: '合同有效期',
          value: formatPeriod(agreement?.validStartTime, agreement?.validEndTime),
          range: { start: agreement?.validStartTime ?? '', end: agreement?.validEndTime ?? '' }
        },
        {
          key: 'traderOrderAgreementVo.sellerAgreementOssId',
          label: '提供方合同',
          value: formatText(agreement?.sellerFileName),
          fileSource: agreement?.sellerAgreementOssId ?? agreement?.sellerAgreementUrl
        },
        {
          key: 'traderOrderAgreementVo.buyerAgreementOssId',
          label: '使用方合同',
          value: formatText(agreement?.buyerFileName),
          fileSource: agreement?.buyerAgreementOssId ?? agreement?.buyerAgreementUrl
        }
      ]
    });
  }

  // 体验订单始终保留订单支付凭证；其他订单按凭证审核或全款普通详情规则展示。
  const shouldShowPaymentVouchers =
    isExperienceOrder.value || currentAuditType.value === 'VOUCHER' || (!isAuditMode.value && agreement?.paymentMethod === '1');
  if (shouldShowPaymentVouchers) {
    sections.push({
      title: '支付凭证',
      items: isExperienceOrder.value
        ? [
            {
              key: 'buyerPaymentVoucher',
              label: '订单支付凭证',
              value: getVoucherFileName(data.buyerPaymentVoucher),
              fileSource: data.buyerPaymentVoucher?.ossId
            }
          ]
        : [
            {
              key: 'sellerServiceFeeVoucher',
              label: accountIdentity.value === '平台方' ? '提供方服务费支付凭证' : '服务费支付凭证',
              value: getVoucherFileName(data.sellerServiceFeeVoucher),
              fileSource: data.sellerServiceFeeVoucher?.ossId
            },
            {
              key: 'buyerServiceFeeVoucher',
              label: accountIdentity.value === '平台方' ? '使用方服务费支付凭证' : '服务费支付凭证',
              value: getVoucherFileName(data.buyerServiceFeeVoucher),
              fileSource: data.buyerServiceFeeVoucher?.ossId
            },
            {
              key: 'buyerPaymentVoucher',
              label: '订单支付凭证',
              value: getVoucherFileName(data.buyerPaymentVoucher),
              fileSource: data.buyerPaymentVoucher?.ossId
            }
          ].filter((item) => {
            // 买卖双方只看本方服务费凭证，平台方保留双方凭证。
            if (accountIdentity.value === '买方') return item.key !== 'sellerServiceFeeVoucher';
            if (accountIdentity.value === '卖方') return item.key !== 'buyerServiceFeeVoucher';
            return true;
          })
    });
  }

  return sections;
});

/** 根据路由订单 id 请求详情并合并到响应式对象。 */
const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;

  await withLoading(async () => {
    const { data } = await getDeliveryOrderDetail(id);
    Object.assign(detail, data);
  }).catch((error) => {
    console.error('加载订单详情失败:', error);
    // ElMessage.error('加载订单详情失败');
  });
};

/**
 * 匹配当前账号在订单中的身份。
 * 买方用用户 userId 匹配，卖方用企业 identityId 匹配；买方匹配优先。
 */
const getAccountIdentity = (userInfo: StoredUserInfo, buyerId: unknown, sellerCompanyNo: unknown): AccountIdentity => {
  if (userInfo.userId != null && buyerId != null && String(userInfo.userId) === String(buyerId)) return '买方';
  if (userInfo.identityId != null && sellerCompanyNo != null && String(userInfo.identityId) === String(sellerCompanyNo)) return '卖方';
  return '平台方';
};

/** 输出身份匹配所需字段，便于联调时核对登录缓存和接口数据。 */
const logCurrentUserInfo = () => {
  const storedUserInfo = localStorage.getItem('userInfo');
  if (!storedUserInfo) {
    console.warn('未找到用户信息缓存');
    console.log('账号身份:', '平台方');
    return;
  }

  try {
    const userInfo = JSON.parse(storedUserInfo) as StoredUserInfo;
    console.log('userId:', userInfo.userId);
    console.log('identityId:', userInfo.identityId);
    console.log('账号身份:', accountIdentity.value);
  } catch (error) {
    console.error('解析用户信息缓存失败:', error);
    console.log('账号身份:', '平台方');
  }
};

/** 返回上一页。 */
const goBack = () => {
  router.back();
};

/** 仅在详情字段文本溢出时显示 Tooltip。 */
const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  // 文件链接项：省略号作用于 .link-text，需检测其溢出；普通字段检测 info-item 本身
  const linkText = target.querySelector('.link-text') as HTMLElement | null;
  const overflowTarget = linkText ?? target;
  activeInfoTooltip.value = overflowTarget.scrollWidth > overflowTarget.clientWidth ? key : '';
};

/** 清除详情字段 Tooltip。 */
const hideInfoTooltip = () => {
  activeInfoTooltip.value = '';
};

/** 根据 URL 或 OSS ID 打开文件预览弹窗。 */
const downloadFile = (fileSource?: string | number | null, fileName?: string) => {
  if (fileSource === undefined || fileSource === null || fileSource === '') {
    ElMessage.warning('文件不存在');
    return;
  }

  const normalizedFileSource = String(fileSource);
  const isUrl = normalizedFileSource.startsWith('http://') || normalizedFileSource.startsWith('https://') || normalizedFileSource.startsWith('//');

  previewFileName.value = fileName ?? '文件预览';

  if (isUrl) {
    previewFileUrl.value = normalizedFileSource;
    previewOssId.value = '';
  } else {
    previewOssId.value = normalizedFileSource;
    previewFileUrl.value = '';
  }

  previewVisible.value = true;
};

/** 打开审核弹窗并重置上一次表单状态。 */
const openAuditDialog = (action: AuditAction) => {
  auditDialog.action = action;
  auditForm.auditOpinion = '';
  auditDialog.visible = true;
  auditFormRef.value?.clearValidate();
};

/**
 * 校验并处理审核动作。
 * 当前交付订单详情尚未接入实际审核接口，仅保留交互提示和流程骨架。
 */
const submitAudit = () => {
  auditFormRef.value?.validate(async (valid) => {
    if (!valid) return;

    // 没有 auditBillId 对应的单据时不能进入审核流程。
    if (!currentAuditBill.value) {
      ElMessage.error('当前订单没有待办任务');
      return;
    }

    try {
      loading.value = true;

      if (auditDialog.action === 'approve') {
        ElMessage.info('交付订单详情不支持审核操作');
      } else {
        if (!auditForm.auditOpinion) {
          ElMessage.error('驳回时必须填写审批意见');
          return;
        }
        ElMessage.info('交付订单详情不支持审核操作');
      }

      ElMessage.success(auditDialog.action === 'approve' ? '审核通过' : '审核驳回');
      auditDialog.visible = false;
      router.back();
    } catch (error: any) {
      const errorMsg = error.response?.data?.msg || error.message || '审批失败';
      ElMessage.error(errorMsg);
    } finally {
      loading.value = false;
    }
  });
};

/** 页面挂载后先加载详情，再输出身份匹配信息用于联调。 */
onMounted(async () => {
  await getDetail();
  logCurrentUserInfo();
});
</script>

<style lang="scss" scoped>
// 文件凭证项：图标固定、文件名窄屏时省略号截断展示（对齐交易平台 link-text 实现）
.file-item {
  display: flex;
  align-items: center;
  gap: 4px;

  .info-label {
    flex: none;
  }
}

.info-link {
  flex: 1;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  // el-link 默认 justify-content: center，拉满剩余宽度后内容会居中远离 label，这里改为左对齐
  justify-content: flex-start;
  // 链接保留 Element Plus type="primary" 主题色，不参与右侧内容配色
  font-weight: 600;
  vertical-align: top;

  :deep(.el-link__inner) {
    display: inline-flex;
    align-items: center;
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

.wide-item {
  grid-column: span 2;
}

:deep(.audit-dialog) {
  --el-dialog-padding-primary: 0;
}

:deep(.audit-dialog .el-dialog__header) {
  position: relative;
  height: 40px;
  padding: 0;
  margin-right: 0;
  text-align: center;
  border-bottom: 1px solid #ebeef5;
}

:deep(.audit-dialog .el-dialog__title) {
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 40px;
}

:deep(.audit-dialog .el-dialog__headerbtn) {
  top: 0;
  width: 40px;
  height: 40px;
}

:deep(.audit-dialog .el-dialog__body) {
  padding: 16px 44px 18px;
}

:deep(.audit-dialog .el-dialog__footer) {
  padding: 0;
}

:deep(.audit-dialog .el-form-item__label) {
  width: 100%;
  max-width: 100%;
  color: #303133;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  justify-content: flex-start;
  padding-right: 0;
}

:deep(.audit-dialog .el-textarea__inner) {
  height: 74px;
  min-height: 74px !important;
  border-radius: 2px;
}

.dialog-footer-center {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 12px 0;
}

/* 审批记录样式 */
.record-section {
  min-height: 200px;
  background: transparent;
  padding: 0;
  box-shadow: none;
  margin-top: 18px;
}

.timeline-panel {
  padding: 8px 0 0 12px;
  margin-top: 0;
  background: transparent;
}

.timeline-item {
  display: flex;
  min-height: 150px;
}

.timeline-axis {
  position: relative;
  width: 32px;
  flex: none;
}

.timeline-dot {
  position: relative;
  z-index: 1;
  display: block;
  width: 14px;
  height: 14px;
  margin: 5px auto 0;
  background: #fff;
  border: 2px solid #303133;
  border-radius: 50%;
}

.timeline-line {
  position: absolute;
  top: 23px;
  left: 50%;
  width: 2px;
  height: calc(100% - 18px);
  background: #303133;
  transform: translateX(-50%);
}

.timeline-item.active {
  .timeline-dot {
    border-color: #177fff;
  }

  .timeline-line {
    background: #177fff;
  }
}

.timeline-content {
  flex: 1;
  margin-left: 12px;
}

.record-time {
  margin-bottom: 18px;
  color: #303133;
  font-size: 13px;
  line-height: 18px;
}

.record-time-primary {
  color: #177fff;
}

.record-card {
  position: relative;
  width: 96%;
  height: 130px;
  padding: 24px 28px;
  overflow: hidden;
  background: #fff;
  background-image: url('@/assets/images/authBackImg.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  background-position: center;
  margin-bottom: 14px;
}

.record-title {
  color: #111827;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
}

.record-operator {
  margin-top: 14px;
  color: #909399;
  font-size: 13px;
  line-height: 20px;
}

.record-message {
  margin-top: 8px;
  color: #606266;
  font-size: 12px;
  line-height: 18px;
}

.empty-record {
  padding: 40px 0;
  text-align: center;
  color: #909399;
  font-size: 14px;
}

/* 账单支付凭证表格样式 */
.bill-voucher-section {
  padding: 18px 14px;
}

.bill-voucher-table {
  width: 100%;

  .voucher-cell {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 16px;
  }

  .voucher-amount {
    flex-shrink: 0;
  }

  :deep(.el-table__header th) {
    height: 44px;
    background: #f0f0f0;
    color: #303133;
    font-weight: 600;
    font-size: 13px;
  }

  :deep(.el-table__body td) {
    height: 58px;
    color: #303133;
    font-size: 13px;
  }

  :deep(.el-link) {
    display: inline-flex;
    min-width: 0;
    align-items: center;
    gap: 4px;
    font-size: 13px;
  }

  :deep(.el-link__inner) {
    min-width: 0;
  }

  :deep(.el-icon) {
    font-size: 14px;
  }
}

/* 订单详情tooltip样式 - 支持长文本换行显示 */
:deep(.order-detail-tooltip) {
  max-width: 500px !important;
  word-wrap: break-word;
  word-break: break-all;
  white-space: normal;
  line-height: 1.5;
}
</style>
