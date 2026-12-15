<!--
  标题：      orderDetail.vue
  功能：      订单详情与审核
  说明：      通过路由参数 id 查询详情，query.mode=audit 时展示审核按钮
  当前版本：   1.2
  开发信息：   Created by 曹奇虎 2026-06-11
  修改记录：
  修改人：        曹奇虎
    -  2026-06-11：参考连接器认证详情页完成订单详情和审核页面
    -  2026-06-17：同步连接器认证详情页样式、审批流程和审核按钮
    -  2026-07-10：按审批类型拆分展示模块，删除未确认字段映射并补充交接注释
    -  2026-06-18：应用useLoading统一loading状态管理
  修改人：        姚磊
    -  2026-10-19：服务费审批详情请求 /traderOrder 时拼接 auditId，其余审批类型不变
    -  2026-10-22：附件文件名去掉回形针小图标
  修改人：        沈鑫
    -  2026-11-09：合约/合同有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），DetailItem 新增 range 渲染分支
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />
      <div class="detail-card">
        <template v-for="section in detailSections" :key="section.title">
          <div class="section-title">{{ section.title }}</div>
          <div class="detail-section">
            <div class="info-panel">
              <div
                v-for="(row, rowIndex) in chunkDetailItems(section.items, 3)"
                :key="`${section.title}-${rowIndex}`"
                class="info-row"
              >
                <el-tooltip
                  v-for="item in row"
                  :key="item.key"
                  effect="dark"
                  placement="top"
                  :content="`${item.label}：${item.value || ''}`"
                  :visible="activeInfoTooltip === item.key"
                >
                  <div
                    class="info-item"
                    :class="{ 'info-item--top': item.file, 'info-item-full': item.wide }"
                    @mouseenter="handleInfoMouseEnter(item.key, $event)"
                    @mouseleave="hideInfoTooltip"
                  >
                    <span class="info-label">{{ item.label }}：</span>
                    <span class="info-value" :class="{ 'file-link-list': item.file }">
                      <el-link
                        v-if="item.file && item.value && item.value !== '无'"
                        class="info-link"
                        type="primary"
                        :underline="false"
                        @click="downloadFile(getFileUrl(item.key), item.value)"
                      >
                        {{ item.value }}
                      </el-link>
                      <el-link
                        v-else-if="item.key === 'contractNo' && item.value && item.value !== '无'"
                        class="info-link"
                        type="primary"
                        :underline="false"
                        @click="openDigitalContractDetail(item.value)"
                      >
                        {{ item.value }}
                      </el-link>
                      <TimeRangeText v-else-if="item.range" :start="item.range.start" :end="item.range.end" placeholder="无" />
                      <template v-else>{{ item.value }}</template>
                    </span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>
        </template>

        <template v-if="showServiceFeeCompare">
          <div class="section-title">服务费调整</div>
          <div class="service-fee-compare-section">
            <div v-for="card in serviceFeeCompareCards" :key="card.key" class="service-fee-compare-item">
              <div class="service-fee-item-title">
                <img src="@/assets/images/Group_223.png" alt="" class="service-fee-icon" />
                <span>{{ card.title }}</span>
              </div>
              <div class="service-fee-card">
                <div class="service-fee-row">
                  <span class="service-fee-label">订单金额</span>
                  <strong>{{ card.orderAmount }}</strong>
                </div>
                <div class="service-fee-row">
                  <span class="service-fee-label">收取方式</span>
                  <span>{{ card.chargeType }}</span>
                </div>
                <div class="service-fee-row service-fee-row--highlight">
                  <span class="service-fee-label-with-icon">
                    <span>提供方服务费</span>
                    <img
                      v-if="card.key === 'after' && card.providerTrend"
                      :src="card.providerTrend === 'up' ? upTrendIcon : downTrendIcon"
                      alt=""
                      :class="[
                        'service-fee-change-icon',
                        card.providerTrend === 'up' ? 'service-fee-change-icon--up' : 'service-fee-change-icon--down'
                      ]"
                    />
                  </span>
                  <strong>{{ card.providerRate }}</strong>
                  <span>{{ card.providerAmount }}</span>
                </div>
                <div class="service-fee-row service-fee-row--highlight">
                  <span class="service-fee-label-with-icon">
                    <span>使用方服务费</span>
                    <img
                      v-if="card.key === 'after' && card.userTrend"
                      :src="card.userTrend === 'up' ? upTrendIcon : downTrendIcon"
                      alt=""
                      :class="['service-fee-change-icon', card.userTrend === 'up' ? 'service-fee-change-icon--up' : 'service-fee-change-icon--down']"
                    />
                  </span>
                  <strong>{{ card.userRate }}</strong>
                  <span>{{ card.userAmount }}</span>
                </div>
                <div class="service-fee-row service-fee-total-row">
                  <span class="service-fee-label">总服务费</span>
                  <strong>{{ card.totalServiceFee }}</strong>
                </div>
              </div>
            </div>
          </div>
        </template>

        <template v-if="showAuditRecords">
          <div class="section-title">审批记录</div>
          <div class="audit-timeline-wrapper">
            <AuditTimeline :nodes="auditNodes" title="" empty-text="暂无审批记录" />
          </div>
        </template>
      </div>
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
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { getDataTradeOrder } from '@/api/dataTrade/order';
import type { AuditBillVo } from '@/api/dataTrade/order';
import { approveAudit, rejectAudit } from '@/api/dataTrade/orderAudit';
import type { TraderOrderDetailVo, TraderOrderServiceFeeVo } from '@/api/dataTrade/orderAudit';
import { useLoading } from '@/composables/useLoading';
import { useOrderDict } from '@/composables/useOrderDict';
import FileViewer from '@/components/FileViewer/index.vue';
import { AuditTimeline, BackBar, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import upTrendIcon from '@/assets/images/shangsheng.png';
import downTrendIcon from '@/assets/images/xiajiang.png';

const route = useRoute();
const router = useRouter();
const { loading, withLoading } = useLoading();

/** 详情字段按行分组，与公共 info-row 三列布局一致 */
function chunkDetailItems<T>(items: T[], size = 3): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}
const { getDeliveryMethodText, getOrderTypeText } = useOrderDict();

// 文件预览相关状态
const previewVisible = ref(false);
const previewOssId = ref<string | number>('');
const previewFileUrl = ref('');
const previewFileName = ref('');

type AuditAction = 'approve' | 'reject';

interface DetailItem {
  key: string;
  label: string;
  value: any;
  file?: boolean;
  strong?: boolean;
  wide?: boolean;
  /** 时间范围：命中时由公共组件 TimeRangeText 渲染（带时分秒 hover 显示完整时间） */
  range?: { start: string; end: string };
}

interface DetailSection {
  title: string;
  items: DetailItem[];
}

interface ServiceFeeCard {
  key: 'before' | 'after';
  title: string;
  orderAmount: any;
  chargeType: any;
  providerRate: any;
  providerAmount: any;
  userRate: any;
  userAmount: any;
  totalServiceFee: any;
  providerTrend: 'up' | 'down' | '';
  userTrend: 'up' | 'down' | '';
}

interface AuditRecord {
  id?: number;
  status: string;
  operator: string;
  content: string;
  time: string;
}

// 审核记录节点（使用公共组件类型）
const auditNodes = ref<ApprovalProgressNode[]>([]);

const createDefaultDetail = (): TraderOrderDetailVo & {
  auditRecords: AuditRecord[];
  auditBills: AuditBillVo[];
  draftServiceFeeVo?: TraderOrderServiceFeeVo | TraderOrderServiceFeeVo[];
} => ({
  orderId: Number(route.params.id) || undefined,
  orderNo: '',
  productName: '',
  productNo: '',
  deliveryMethodText: '',
  sellerCompanyName: '',
  totalAmount: undefined,
  sellerFeeAmount: undefined,
  buyerFeeAmount: undefined,
  createTime: '',
  buyerName: '',
  industryCatName: '',
  validStartTime: '',
  validEndTime: '',
  usage: '',
  traderOrderContractVo: undefined,
  traderOrderAgreementVo: undefined,
  traderOrderServiceFeeVo: undefined,
  traderOrderFileVoList: [],
  workflowList: [],
  currentTaskId: undefined,
  canAudit: false,
  auditRecords: [],
  auditBills: [],
  draftServiceFeeVo: []
});

const detail = reactive<
  TraderOrderDetailVo & {
    auditRecords: AuditRecord[];
    auditBills: AuditBillVo[];
    draftServiceFeeVo?: TraderOrderServiceFeeVo | TraderOrderServiceFeeVo[];
  }
>(createDefaultDetail());
// 当前审核单据信息（从 auditBills 数组中查找）
const currentAuditBill = computed<AuditBillVo | undefined>(() => {
  const auditBillId = String(route.query.auditBillId || '');
  if (!auditBillId || !Array.isArray(detail.auditBills)) {
    return undefined;
  }
  return detail.auditBills.find((bill) => String(bill.id) === auditBillId);
});

const activeInfoTooltip = ref('');
const auditFormRef = ref<FormInstance>();
const auditDialog = reactive({
  visible: false,
  action: 'approve' as AuditAction
});
const auditForm = reactive({
  auditOpinion: ''
});

// 审批类型只做展示判断，不在当前文件里做接口字段映射或类型转换。
const isAuditMode = computed(() => route.query.mode === 'audit');
const currentAuditType = computed(() =>
  String(route.query.auditType || currentAuditBill.value?.type || currentAuditBill.value?.typeName || detail.auditType || '')
);
const isServiceFeeAudit = computed(
  () => currentAuditType.value === 'serviceFee' || currentAuditType.value === 'SERVICE_FEE' || currentAuditType.value === '服务费调整审批'
);
const isContractAudit = computed(
  () =>
    currentAuditType.value === 'contract' ||
    currentAuditType.value === 'CONTRACT' ||
    currentAuditType.value === '合同审批' ||
    currentAuditType.value === '合同审核'
);
const isPaymentVoucherAudit = computed(
  () => currentAuditType.value === 'paymentVoucher' || currentAuditType.value === 'VOUCHER' || currentAuditType.value === '付款凭证审批'
);
const showAuditRecords = computed(() => !isAuditMode.value);
const showServiceFeeCompare = computed(() => isServiceFeeAudit.value);

const auditRules = computed<FormRules>(() => ({
  auditOpinion: auditDialog.action === 'reject' ? [{ required: true, message: '请输入审批意见', trigger: 'blur' }] : []
}));

// 有效期只展示日期部分，避免接口返回时间时分秒影响展示。
const formatDateOnly = (value?: string | number) =>
  String(value || '')
    .trim()
    .slice(0, 10);
const formatPeriod = (start?: string, end?: string) => {
  const startText = formatDateOnly(start);
  const endText = formatDateOnly(end);
  if (startText && endText) return `${startText} ~ ${endText}`;
  if (startText) return startText;
  if (endText) return endText;
  return '无';
};

// 基础信息模块：所有审批类型都展示。
const createBaseSections = (): DetailSection[] => [
  {
    title: '订单基本信息',
    items: [
      { key: 'orderNo', label: '订单编号', value: detail.orderNo || '无' },
      { key: 'productName', label: '产品名称', value: detail.productName || '无' },
      { key: 'productNo', label: '产品标识', value: detail.productNo || '无' },
      { key: 'industryCatName', label: '行业分类', value: detail.industryCatName || '无' },
      { key: 'deliveryMethodText', label: '交付方式', value: getDeliveryMethodText(detail.deliveryMethod) || '无' },
      { key: 'orderTypeName', label: '订单类型', value: getOrderTypeText(detail.orderType) || '无' },
      { key: 'sellerCompanyName', label: '提供方名称', value: detail.sellerCompanyName || '无' },
      {
        key: 'totalAmount',
        label: '订单金额',
        value:
          detail.totalAmount != null && detail.totalAmount !== ''
            ? `¥${Number(detail.totalAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : '无',
        strong: true
      },
      {
        key: 'sellerFeeAmount',
        label: '提供方服务费金额',
        value:
          detail.sellerFeeAmount != null && detail.sellerFeeAmount !== ''
            ? `¥${Number(detail.sellerFeeAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : '无',
        strong: true
      },
      {
        key: 'buyerFeeAmount',
        label: '使用方服务费金额',
        value:
          detail.buyerFeeAmount != null && detail.buyerFeeAmount !== ''
            ? `¥${Number(detail.buyerFeeAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : '无',
        strong: true
      },
      { key: 'createTime', label: '创建时间', value: detail.createTime || '无' }
    ]
  },
  {
    title: '使用方信息',
    items: [
      { key: 'buyerName', label: '使用方名称', value: detail.buyerName || '无' },
      { key: 'industryCatName', label: '应用行业', value: detail.industryCatName || '无' },
      { key: 'buyerConnNo', label: '连接器标识', value: detail.buyerConnNo || '无' },
      { key: 'usage', label: '使用目的及方式', value: detail.usage || '无' }
    ]
  },
  {
    title: '数字合约信息',
    items: [
      { key: 'contractName', label: '数字合约名称', value: detail.traderOrderContractVo?.contractName || '无' },
      { key: 'contractNo', label: '合约标识', value: detail.traderOrderContractVo?.contractNo || '无' },
      { key: 'signTime', label: '合约签订时间', value: detail.traderOrderContractVo?.signTime || '无' },
      {
        key: 'validTime',
        label: '合约有效期',
        value: formatPeriod(detail.traderOrderContractVo?.validStartTime, detail.traderOrderContractVo?.validEndTime),
        range: { start: detail.traderOrderContractVo?.validStartTime ?? '', end: detail.traderOrderContractVo?.validEndTime ?? '' }
      }
    ]
  }
];

const createContractSection = (): DetailSection => ({
  title: '合同信息',
  items: [
    { key: 'agreementName', label: '合同名称', value: detail.traderOrderAgreementVo?.agreementName || '无' },
    {
      key: 'agreementAmount',
      label: '合同金额',
      value:
        detail.traderOrderAgreementVo?.agreementAmount != null && detail.traderOrderAgreementVo?.agreementAmount !== ''
          ? `¥${Number(detail.traderOrderAgreementVo.agreementAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          : '无',
      strong: true
    },
    {
      key: 'agreementSignTime',
      label: '合同签订时间',
      value: detail.traderOrderAgreementVo?.buyerSignTime || detail.traderOrderAgreementVo?.sellerSignTime || '无'
    },
    {
      key: 'agreementValidPeriod',
      label: '合同有效期',
      value: formatPeriod(detail.traderOrderAgreementVo?.validStartTime, detail.traderOrderAgreementVo?.validEndTime),
      range: { start: detail.traderOrderAgreementVo?.validStartTime ?? '', end: detail.traderOrderAgreementVo?.validEndTime ?? '' }
    },
    { key: 'sellerAgreement', label: '提供方合同', value: detail.traderOrderAgreementVo?.sellerFileName || '无', file: true },
    { key: 'buyerAgreement', label: '使用方合同', value: detail.traderOrderAgreementVo?.buyerFileName || '无', file: true }
  ]
});

const createPaymentVoucherSection = (): DetailSection => {
  const files = detail.traderOrderFileVoList || [];
  //   service_fee_seller - 提供方服务费凭证
  //   service_fee_buyer  - 使用方服务费凭证
  //   payment_buyer      - 使用方支付凭证（即"订单支付凭证"）
  //   payment_seller     - 提供方支付凭证（历史兼容）
  const sellerFee = files.find((f) => f.fileType === 'service_fee_seller');
  const buyerFee = files.find((f) => f.fileType === 'service_fee_buyer');
  const orderPayment = files.find((f) => f.fileType === 'payment_buyer' || f.fileType === 'payment');

  return {
    title: '支付凭证',
    items: [
      { key: 'sellerFeeVoucher', label: '提供方服务费支付凭证', value: sellerFee?.fileName || sellerFee?.originalName || '无', file: true },
      { key: 'buyerFeeVoucher', label: '使用方服务费支付凭证', value: buyerFee?.fileName || buyerFee?.originalName || '无', file: true },
      { key: 'orderPayment', label: '订单支付凭证', value: orderPayment?.fileName || orderPayment?.originalName || '无', file: true }
    ]
  };
};

// 三类审批展示模块不同：服务费调整不展示合同/凭证，合同审批展示合同，付款凭证审批展示合同和凭证。
const detailSections = computed<DetailSection[]>(() => {
  const sections = createBaseSections();
  if (isServiceFeeAudit.value) return sections;
  if (isContractAudit.value) return [...sections, createContractSection()];
  if (isPaymentVoucherAudit.value) return [...sections, createContractSection(), createPaymentVoucherSection()];
  return [...sections, createContractSection(), createPaymentVoucherSection()];
});

const normalizeDraftServiceFee = (draftServiceFeeVo?: TraderOrderServiceFeeVo | TraderOrderServiceFeeVo[]): TraderOrderServiceFeeVo | undefined => {
  if (Array.isArray(draftServiceFeeVo)) {
    return draftServiceFeeVo[0];
  }
  return draftServiceFeeVo;
};

const serviceFeeCompareCards = computed<ServiceFeeCard[]>(() => {
  const serviceFee = detail.traderOrderServiceFeeVo;
  const draftServiceFee = normalizeDraftServiceFee(detail.draftServiceFeeVo);
  if (!serviceFee) return [];

  const formatFee = (amount?: number, proportion?: number) => {
    const amountStr = amount ? `¥${amount.toLocaleString('zh-CN')}` : '无';
    const proportionStr = proportion ? `${proportion}%` : '无';
    return { amount: amountStr, proportion: proportionStr };
  };

  const formatTotalFee = (source: TraderOrderServiceFeeVo) => {
    const sellerFeeAmount = Number(source.sellerFeeAmount);
    const buyerFeeAmount = Number(source.buyerFeeAmount);
    if (!Number.isFinite(sellerFeeAmount) || !Number.isFinite(buyerFeeAmount)) return '无';
    return `¥${(sellerFeeAmount + buyerFeeAmount).toLocaleString('zh-CN')}`;
  };

  const calcTrend = (afterValue?: number, beforeValue?: number): 'up' | 'down' | '' => {
    const afterNum = Number(afterValue);
    const beforeNum = Number(beforeValue);
    if (!Number.isFinite(afterNum) || !Number.isFinite(beforeNum) || afterNum === beforeNum) return '';
    return afterNum > beforeNum ? 'up' : 'down';
  };

  // 收取方式文案：优先用后端 feeTypeName；否则根据 feeType 编码（1=按比例；2=自定义金额）派生
  const resolveChargeTypeText = (source?: TraderOrderServiceFeeVo): string => {
    if (!source) return '无';
    if (source.feeTypeName) return source.feeTypeName;
    if (source.feeType === '2' || source.feeType === 2 || String(source.feeType) === '2') return '自定义金额';
    if (source.feeType === '1' || source.feeType === 1 || String(source.feeType) === '1') return '按比例收取';
    return '无';
  };

  const before = formatFee(serviceFee.buyerFeeAmount, serviceFee.buyerFeeProportion);
  const beforeSeller = formatFee(serviceFee.sellerFeeAmount, serviceFee.sellerFeeProportion);

  const afterSource = draftServiceFee || serviceFee;
  const after = formatFee(afterSource.buyerFeeAmount, afterSource.buyerFeeProportion);
  const afterSeller = formatFee(afterSource.sellerFeeAmount, afterSource.sellerFeeProportion);

  // 自定义金额收取方式下：隐藏百分比，金额不带括号
  const isCustom = (source?: TraderOrderServiceFeeVo) => {
    if (!source) return false;
    return source.feeType === '2' || source.feeType === 2 || String(source.feeType) === '2';
  };
  const beforeCustom = isCustom(serviceFee);
  const afterCustom = isCustom(afterSource);
  return [
    {
      key: 'before',
      title: '调整前',
      orderAmount: detail.totalAmount ? `¥${detail.totalAmount.toLocaleString('zh-CN')}` : '无',
      chargeType: resolveChargeTypeText(serviceFee),
      providerRate: beforeCustom ? '' : beforeSeller.proportion,
      providerAmount: beforeCustom ? beforeSeller.amount : `(${beforeSeller.amount})`,
      userRate: beforeCustom ? '' : before.proportion,
      userAmount: beforeCustom ? before.amount : `(${before.amount})`,
      totalServiceFee: formatTotalFee(serviceFee),
      providerTrend: '',
      userTrend: ''
    },
    {
      key: 'after',
      title: '调整后',
      orderAmount: detail.totalAmount ? `¥${detail.totalAmount.toLocaleString('zh-CN')}` : '无',
      chargeType: resolveChargeTypeText(afterSource) !== '无' ? resolveChargeTypeText(afterSource) : resolveChargeTypeText(serviceFee),
      providerRate: afterCustom ? '' : afterSeller.proportion,
      providerAmount: afterCustom ? afterSeller.amount : `(${afterSeller.amount})`,
      userRate: afterCustom ? '' : after.proportion,
      userAmount: afterCustom ? after.amount : `(${after.amount})`,
      totalServiceFee: formatTotalFee(afterSource),
      providerTrend: calcTrend(afterSource.sellerFeeAmount, serviceFee.sellerFeeAmount),
      userTrend: calcTrend(afterSource.buyerFeeAmount, serviceFee.buyerFeeAmount)
    }
  ];
});

const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;

  await withLoading(async () => {
    const auditId = route.query.auditBillId;
    const isServiceFeeDetail =
      route.query.mode === 'view' && String(route.query.auditType || '') === 'SERVICE_FEE' && auditId != null && auditId !== '';
    const { data } = await getDataTradeOrder(id, isServiceFeeDetail ? { auditId: String(auditId) } : undefined);
    Object.assign(detail, createDefaultDetail(), data || {});

    // 保存 auditBills 数组
    if (Array.isArray(data?.auditBills)) {
      detail.auditBills = data.auditBills;
    } else {
      detail.auditBills = [];
    }
    detail.draftServiceFeeVo = Array.isArray(data?.draftServiceFeeVo) ? data.draftServiceFeeVo : data?.draftServiceFeeVo || [];

    // 转换审批记录为 AuditTimeline 需要的格式
    if (Array.isArray(detail.workflowList)) {
      auditNodes.value = [...detail.workflowList]
        .sort((a, b) => new Date(b.createTime || 0).getTime() - new Date(a.createTime || 0).getTime())
        .map((item, index) => ({
          nodeCode: String(item.id || index),
          nodeName: item.operatorNickName || '',
          status: getAuditStatus(item.operator || ''),
          statusText: item.operator || '',
          finishTime: item.createTime || '',
          approverText: item.operatorNickName || '',
          message: item.operatorRole === 'platform' ? item.remark || undefined : undefined
        }));
    } else {
      auditNodes.value = [];
    }
  }, '正在加载订单详情...').catch(() => {
    Object.assign(detail, createDefaultDetail());
  });
};

/**
 * 将审批状态文本映射为 AuditTimeline 需要的状态码
 */
const getAuditStatus = (statusText: string): 'doing' | 'done' | 'reject' => {
  if (!statusText) return 'done';
  const text = statusText.toLowerCase();
  if (text.includes('驳回') || text.includes('reject') || text.includes('拒绝')) {
    return 'reject';
  }
  if (text.includes('进行中') || text.includes('待') || text.includes('doing') || text.includes('处理中')) {
    return 'doing';
  }
  return 'done';
};

const goBack = () => {
  router.back();
};

const openDigitalContractDetail = (contractNo: string) => {
  if (!contractNo) {
    ElMessage.warning('合约标识不存在');
    return;
  }
  router.push(`/dataTradeDemandAuditDetail/digitalContractDetail/${encodeURIComponent(contractNo)}`);
};

const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  // 仅在文本溢出时显示 tooltip，避免信息项频繁闪烁。
  activeInfoTooltip.value = target.scrollWidth > target.clientWidth ? key : '';
};

const hideInfoTooltip = () => {
  activeInfoTooltip.value = '';
};

const downloadFile = (fileSource?: string, fileName?: string) => {
  if (!fileSource) {
    ElMessage.warning('文件不存在');
    return;
  }

  // 判断 fileSource 是 URL 还是 OSS ID
  // 如果是 URL（包含 http:// 或 https:// 或 //），则使用 fileUrl
  // 否则使用 ossId
  const isUrl = fileSource.startsWith('http://') || fileSource.startsWith('https://') || fileSource.startsWith('//');

  previewFileName.value = fileName || '文件预览';

  if (isUrl) {
    // 使用 URL 预览
    previewFileUrl.value = fileSource;
    previewOssId.value = '';
  } else {
    // 使用 OSS ID 预览
    previewOssId.value = fileSource;
    previewFileUrl.value = '';
  }

  previewVisible.value = true;
};

// 根据文件项的 key 获取文件来源（优先返回 ossId，其次 fileUrl）
// downloadFile 会自动判断字符串是 URL 还是 ossId 分别走 FileViewer 的不同预览
const getFileUrl = (key: string): string => {
  const files = detail.traderOrderFileVoList || [];
  const pick = (predicate: (f: any) => boolean) => {
    const hit = files.find(predicate);
    if (!hit) return '';
    // 优先返回 ossId（走鉴权预览），退化到 fileUrl
    return hit.ossId != null && hit.ossId !== '' ? String(hit.ossId) : hit.fileUrl || '';
  };

  const urlMap: Record<string, string> = {
    sellerAgreement: (detail.traderOrderAgreementVo?.sellerAgreementOssId as any)
      ? String(detail.traderOrderAgreementVo?.sellerAgreementOssId)
      : detail.traderOrderAgreementVo?.sellerAgreementUrl || '',
    buyerAgreement: (detail.traderOrderAgreementVo?.buyerAgreementOssId as any)
      ? String(detail.traderOrderAgreementVo?.buyerAgreementOssId)
      : detail.traderOrderAgreementVo?.buyerAgreementUrl || '',
    sellerFeeVoucher: pick((f) => f.fileType === 'service_fee_seller'),
    buyerFeeVoucher: pick((f) => f.fileType === 'service_fee_buyer'),
    orderPayment: pick((f) => f.fileType === 'payment_buyer' || f.fileType === 'payment')
  };
  return urlMap[key] || '';
};

const openAuditDialog = (action: AuditAction) => {
  // 每次打开弹窗都重置表单，避免沿用上一次输入和校验状态。
  auditDialog.action = action;
  auditForm.auditOpinion = '';
  auditDialog.visible = true;
  auditFormRef.value?.clearValidate();
};

const submitAudit = async () => {
  // 驳回时需校验审批意见,通过时允许为空
  const valid = await auditFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  // 检查当前审核单据信息
  if (!currentAuditBill.value) {
    ElMessage.error('未找到当前审核单据信息');
    return;
  }

  const auditId = currentAuditBill.value.id;
  const taskId = currentAuditBill.value.currentTaskId;

  // 验证必要参数
  if (!auditId || !taskId) {
    ElMessage.error('当前订单没有待办任务');
    return;
  }

  await withLoading(
    async () => {
      const params = {
        auditId: String(auditId),
        taskId: String(taskId),
        message: auditForm.auditOpinion || ''
      };

      // 驳回调用 rejectAudit 接口,通过调用 approveAudit 接口
      if (auditDialog.action === 'reject') {
        await rejectAudit(params);
      } else {
        await approveAudit(params);
      }

      ElMessage.success('审批成功');
      auditDialog.visible = false;
      router.back();
    },
    auditDialog.action === 'approve' ? '正在审核通过...' : '正在审核驳回...'
  ).catch((error) => {
    ElMessage.error(error?.msg || '审批失败');
  });
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.info-item {
  min-width: 0;
  overflow: hidden;
}

.info-link {
  flex: 1 1 auto;
  min-width: 0;
  vertical-align: top;

  :deep(.el-link__inner) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.wide-item {
  grid-column: span 2;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.service-fee-compare-section {
  display: flex;
  gap: 26px;
  padding: 24px 16px 32px;
  background: #ffffff;
  border-radius: 0;
}

.service-fee-compare-item {
  /* 移除 flex: 1，让容器根据内容宽度自适应 */
}

.service-fee-item-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 50px;
  height: 22px;
  margin-bottom: 16px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #333333;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.service-fee-icon {
  width: 26px;
  height: 26px;
}

.service-fee-card {
  width: 427px;
  min-height: 20px;
  padding: 0;
  background: #ffffff;
  box-shadow: 0px 4px 6px 0px rgba(0, 0, 0, 0.09);
  border-radius: 8px 8px 8px 8px;
  box-sizing: border-box;
}

.service-fee-card--before {
  background: #ffffff;
}

.service-fee-row {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  column-gap: 10px;
  height: 22px;
  margin-top: 16px;
  padding-left: 16px;
  padding-right: 16px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #555555;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.service-fee-label {
  color: #555555;
}

.service-fee-label-with-icon {
  display: flex;
  align-items: center;
  gap: 15px;
  color: #555555;
}

.service-fee-change-icon {
  width: 16px;
  height: 16px;
}

.service-fee-row--highlight {
  padding-left: 16px;
  padding-right: 16px;
  margin: 16px 0 0 0;
  background: transparent;
}

.service-fee-total-row {
  height: 36px;
  margin-top: 16px;
  padding-left: 16px;
  padding-right: 16px;
  background: #e8f2ff;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #555555;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

// 审核记录时间轴（公共组件 AuditTimeline 自带样式）
.audit-timeline-wrapper {
  margin-top: 18px;
  margin-bottom: 24px;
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
</style>
