<!--
  标题：      orderDetail.vue
  功能：      订单详情展示
  说明：      通过路由参数 id 查询详情，支持审核模式(mode=audit)
  当前版本：   1.6
  开发信息：   Created by 曹奇虎 2026-06-11
  修改记录：
  修改人：        曹奇虎
    -  2026-06-11：参考连接器认证详情页完成订单详情页面
    -  2026-06-17：全局样式统一为连接器认证详情页规范，移除审核模块，底部返回按钮整合至顶部返回栏
  修改人：       李杰
    -  2026-07-05：根据OpenAPI文档修正详情字段映射，适配嵌套对象结构
    -  2026-07-18：新增审核模式支持(mode=audit),根据auditType展示不同审核内容
    -  2026-07-18：新增审批记录展示，修复假数据闪现问题（使用空数据初始化）
    -  2026-07-18：应用useLoading统一loading状态管理
    -  2026-07-24：修复审核类型大小写不匹配问题，CONTRACT/VOUCHER需要大写
    -  2026-07-24：更新审核接口为统一的v3工作流接口（auditId + taskId）
    -  2026-10-22：附件与凭证文件名去掉回形针小图标
  修改人：        沈鑫
    -  2026-11-09：合约/合同有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），DetailItem 新增 range 渲染分支
-->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />
      <div v-loading="loading" class="detail-card">
        <template v-for="section in detailSections" :key="section.title">
          <div class="section-title">{{ section.title }}</div>
          <div class="detail-section">
            <div class="info-panel">
              <div v-for="(row, rowIndex) in chunkDetailItems(section.items)" :key="`${section.title}-${rowIndex}`" class="info-row">
                <el-tooltip
                  v-for="item in row"
                  :key="item.key"
                  effect="dark"
                  placement="top-start"
                  :content="`${item.label}：${item.value || ''}`"
                  :visible="activeInfoTooltip === item.key"
                  popper-class="order-detail-tooltip"
                >
                  <div
                    class="info-item"
                    :class="{ 'info-item--top file-item': item.file, 'wide-item': item.wide }"
                    @mouseenter="handleInfoMouseEnter(item.key, $event)"
                    @mouseleave="hideInfoTooltip"
                  >
                    <span class="info-label">{{ item.label }}：</span>
                    <span class="info-value">
                      <el-link
                        v-if="item.file && item.value"
                        class="info-link"
                        type="primary"
                        :underline="false"
                        @click="downloadFile(getFileUrl(item.key), item.value)"
                      >
                        <span class="link-text">{{ item.value }}</span>
                      </el-link>
                      <el-link
                        v-else-if="item.key === 'contractCode' && item.value"
                        class="info-link"
                        type="primary"
                        :underline="false"
                        @click="openDigitalContractDetail(item.value)"
                      >
                        <span class="link-text">{{ item.value }}</span>
                      </el-link>
                      <el-link v-else-if="item.stagesLink" class="info-link" type="primary" :underline="false" @click="paymentStagesVisible = true">
                        <span class="link-text">{{ item.value }}</span>
                      </el-link>
                      <!-- 有效期等时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
                      <TimeRangeText v-else-if="item.range" :start="item.range.start" :end="item.range.end" placeholder="无" />
                      <template v-else>{{ item.value || '无' }}</template>
                    </span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>
        </template>

        <!-- 账单支付凭证区块（仅预付款/按量计费订单显示） -->
        <template v-if="showBillPaymentVouchers">
          <div class="section-title">账单支付凭证</div>
          <div class="detail-section bill-voucher-section">
            <el-table :data="detail.billPaymentVoucherList" border stripe class="bill-voucher-table">
              <el-table-column label="所属账期" prop="billPeriodLabel" min-width="120">
                <template #default="{ row }">
                  {{ row.billPeriodLabel || '无' }}
                </template>
              </el-table-column>
              <el-table-column label="用量" prop="usageText" min-width="100">
                <template #default="{ row }">
                  {{ row.usageText || '无' }}
                </template>
              </el-table-column>
              <el-table-column label="账单金额" prop="billAmount" min-width="120">
                <template #default="{ row }">
                  {{ row.billAmount ? `¥${row.billAmount}` : '无' }}
                </template>
              </el-table-column>
              <el-table-column v-if="!isExperienceOrder" label="提供方服务费凭证" prop="sellerServiceFeeVoucher" min-width="180">
                <template #default="{ row }">
                  <template v-if="getBillVoucherFiles(row, 'sellerServiceFeeVoucher').length > 0">
                    <div v-for="(file, idx) in getBillVoucherFiles(row, 'sellerServiceFeeVoucher')" :key="`seller-${idx}`" class="bill-file-link">
                      <el-link type="primary" :underline="false" @click="downloadFile(file.ossId, file.fileName)">
                        {{ file.fileName }}
                      </el-link>
                    </div>
                  </template>
                  <span v-else>无</span>
                </template>
              </el-table-column>
              <el-table-column v-if="!isExperienceOrder" label="使用方服务费凭证" prop="buyerServiceFeeVoucher" min-width="180">
                <template #default="{ row }">
                  <template v-if="getBillVoucherFiles(row, 'buyerServiceFeeVoucher').length > 0">
                    <div v-for="(file, idx) in getBillVoucherFiles(row, 'buyerServiceFeeVoucher')" :key="`buyer-fee-${idx}`" class="bill-file-link">
                      <el-link type="primary" :underline="false" @click="downloadFile(file.ossId, file.fileName)">
                        {{ file.fileName }}
                      </el-link>
                    </div>
                  </template>
                  <span v-else>无</span>
                </template>
              </el-table-column>
              <el-table-column label="使用方账单凭证" prop="buyerPaymentVoucher" min-width="180" align="center">
                <template #default="{ row }">
                  <template v-if="getBillVoucherFiles(row, 'buyerPaymentVoucher').length > 0">
                    <div v-for="(file, idx) in getBillVoucherFiles(row, 'buyerPaymentVoucher')" :key="`buyer-payment-${idx}`" class="bill-file-link">
                      <el-link type="primary" :underline="false" @click="downloadFile(file.ossId, file.fileName)">
                        {{ file.fileName }}
                      </el-link>
                    </div>
                  </template>
                  <span v-else>无</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </template>
        <template v-if="showAuditRecords">
          <div class="section-title">审批记录</div>
          <div class="detail-section record-section">
            <div class="info-panel">
              <div v-if="detail.auditRecords && detail.auditRecords.length > 0" class="timeline-panel">
                <div v-for="(record, index) in detail.auditRecords" :key="record.id || index" class="timeline-item" :class="{ active: index === 0 }">
                  <div class="timeline-axis">
                    <span class="timeline-dot"></span>
                    <span v-if="index !== detail.auditRecords.length - 1" class="timeline-line"></span>
                  </div>
                  <div class="timeline-content">
                    <div class="record-time" :class="{ 'record-time-primary': index === 0 }">{{ record.time }}</div>
                    <div class="record-card">
                      <div class="record-title">{{ record.status }}</div>
                      <div class="record-operator">{{ record.operator }}</div>
                      <div v-if="record.content" class="record-message">审批意见：{{ record.content }}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="empty-record">暂无审批记录</div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <div v-if="isAuditMode" class="detail-page-footer">
      <el-button plain type="primary" @click="openAuditDialog('reject')">驳回</el-button>
      <el-button type="primary" @click="openAuditDialog('approve')">通过</el-button>
    </div>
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

  <!-- 付款阶段详情弹框（预付款分期） -->
  <el-dialog v-model="paymentStagesVisible" title="出账周期" width="480px" append-to-body :close-on-click-modal="false">
    <div class="payment-stages-dialog">
      <div v-for="(stage, index) in paymentStages" :key="index" class="payment-stage-item">
        <div class="stage-cell">
          <span class="stage-label">{{ getPaymentStageLabel(index) }}</span>
          <span class="stage-value">{{ stage.amount }}元</span>
        </div>
        <div class="stage-cell stage-cell--time">
          <span class="stage-label">付款时间</span>
          <span class="stage-value">{{ stage.payTime || '无' }}</span>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button type="primary" @click="paymentStagesVisible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="DataTradeOrderDetail">
import { computed, reactive, ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { getDataTradeOrder } from '@/api/dataTrade/order';
import { getAgreementConfirmInfo } from '@/api/dataManagement/orderManagement';
import { approveAudit, rejectAudit } from '@/api/dataTrade/orderAudit';
import { useLoading } from '@/composables/useLoading';
import { useOrderDict } from '@/composables/useOrderDict';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';

const route = useRoute();
const router = useRouter();
const { loading, withLoading } = useLoading();
const { getDeliveryMethodText, getOrderTypeText, getPaymentMethodText, getBillingCycleText } = useOrderDict();

// 文件预览相关状态
const previewVisible = ref(false);
const previewFileUrl = ref<string>('');
const previewOssId = ref<string | number>('');
const previewFileName = ref('');

type AuditAction = 'approve' | 'reject';

interface DetailItem {
  key: string;
  label: string;
  value: string;
  file?: boolean;
  strong?: boolean;
  wide?: boolean;
  stagesLink?: boolean;
  /** 时间范围：命中时由公共组件 TimeRangeText 渲染（带时分秒 hover 显示完整时间） */
  range?: { start: string; end: string };
}
interface DetailSection {
  title: string;
  items: DetailItem[];
}

const DETAIL_ROW_SIZE = 3;

/** 详情字段按三列网格分行，避免单行超过 3 项单独换行 */
const chunkDetailItems = (items: DetailItem[]) => {
  const rows: DetailItem[][] = [];
  for (let i = 0; i < items.length; i += DETAIL_ROW_SIZE) {
    rows.push(items.slice(i, i + DETAIL_ROW_SIZE));
  }
  return rows;
};

const initDetail = () => ({
  id: route.params.id,
  orderNo: '',
  productName: '',
  productCode: '',
  industry: '',
  deliveryType: '',
  orderTypeName: '',
  providerName: '',
  orderAmount: '',
  buyerFeeAmount: '',
  sellerFeeAmount: '',
  createTime: '',
  userName: '',
  applicationIndustry: '',
  buyerConnNo: '',
  usagePurpose: '',
  digitalContractName: '',
  contractCode: '',
  contractSignTime: '',
  contractValidPeriod: '',
  // 有效期原始起止值（供 TimeRangeText 渲染与 hover 显示完整时间）
  contractValidStart: '',
  contractValidEnd: '',
  contractName: '',
  contractAmount: '',
  contractFileSignTime: '',
  contractFileValidPeriod: '',
  contractFileValidStart: '',
  contractFileValidEnd: '',
  sellerAgreementUrl: '',
  sellerAgreementFileName: '',
  buyerAgreementUrl: '',
  buyerAgreementFileName: '',
  sellerServiceFeeVoucher: '',
  sellerServiceFeeVoucherOssId: '',
  buyerServiceFeeVoucher: '',
  buyerServiceFeeVoucherOssId: '',
  orderPaymentVoucher: '',
  orderPaymentVoucherOssId: '',
  auditRecords: [],
  // 审核相关字段（从auditBills中获取）
  currentAuditBill: null as any, // 当前审核单据信息
  // 账单支付凭证列表（预付款/按量计费订单专用）
  billPaymentVoucherList: [] as any[],
  // 付款方式（用于判断是否显示账单支付凭证区块）
  paymentMethod: ''
});

const detail = reactive<Record<string, any>>(initDetail());
const activeInfoTooltip = ref('');
const auditFormRef = ref<FormInstance>();
const auditDialog = reactive({
  visible: false,
  action: 'approve' as AuditAction
});
const auditForm = reactive({
  auditOpinion: ''
});

// 判断是否为审核模式
const isAuditMode = computed(() => route.query.mode === 'audit');
const currentAuditType = computed(() => String(route.query.auditType || ''));
// 是否显示审批记录（凭证审核时显示）
const showAuditRecords = computed(() => currentAuditType.value === 'VOUCHER');

const isExperienceOrder = computed(() => String(detail.orderType ?? '') === '2');
const isFreeExperienceOrder = computed(() => {
  if (!isExperienceOrder.value) return false;
  const amount = Number(detail.totalAmount);
  return !Number.isFinite(amount) || amount <= 0;
});

const isDigitalContractSigned = computed(() => Boolean(detail.contractSignTime));
const isPrepayment = computed(() => String(detail?.traderOrderAgreementVo?.paymentMethod ?? '') === '2');
const paymentStages = computed(() => {
  const stages = detail?.traderOrderAgreementVo?.paymentStages;
  return Array.isArray(stages) ? stages : [];
});
const paymentStagesVisible = ref(false);
const getPaymentStageLabel = (index: number) => (index === 0 ? '首付款金额' : `第${index + 1}笔付款金额`);
const isAgreementSigned = computed(() => {
  const agreement = detail.traderOrderAgreementVo;
  if (!agreement) return false;
  return ['1', '2'].includes(String(agreement.status)) || Boolean(agreement.buyerSignTime && agreement.sellerSignTime);
});

// 判断是否显示账单支付凭证区块（预付款或按量计费订单）
const showBillPaymentVouchers = computed(() => {
  // 付款方式：1-全款，2-预付款，3-按量计费
  const paymentMethod = detail.paymentMethod;
  return (
    (paymentMethod === '2' || paymentMethod === '3' || paymentMethod === 2 || paymentMethod === 3) &&
    Array.isArray(detail.billPaymentVoucherList) &&
    detail.billPaymentVoucherList.length > 0
  );
});

// 审核表单校验规则
const auditRules = computed<FormRules>(() => {
  // 驳回时必填审批意见
  if (auditDialog.action === 'reject') {
    return {
      auditOpinion: [{ required: true, message: '请输入审批意见', trigger: 'blur' }]
    };
  }
  // 通过时审批意见可选
  return {
    auditOpinion: []
  };
});

// 金额字段可能由接口返回 number 或已格式化字符串，统一转成页面展示文案。
const formatAmount = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return '无';
  if (typeof value === 'number') return `¥${value.toLocaleString('zh-CN')}`;
  return value;
};

// 有效期只展示日期部分，避免接口返回时间时分秒影响展示。
const formatDateOnly = (value?: string | number) =>
  String(value || '')
    .trim()
    .slice(0, 10);
const formatPeriod = (start?: string, end?: string) => {
  const startText = formatDateOnly(start);
  const endText = formatDateOnly(end);
  const period = [startText, endText].filter(Boolean).join(' ~ ');
  return period || '无';
};

// 按 OpenAPI 字段直接赋值，避免多字段兜底映射；仅做展示层格式化（金额、时间区间、字典翻译）。
const normalizeDetail = (data: Record<string, any>) => {
  const base = initDetail();
  const contract = data.traderOrderContractVo || {};
  const agreement = data.traderOrderAgreementVo || {};

  return {
    ...base,
    ...data,
    id: data.orderId ?? base.id,
    orderNo: data.orderNo ?? '',
    productName: data.productName ?? '',
    productCode: data.productNo ?? '',
    industry: data.industryCatName ?? '',
    deliveryType: getDeliveryMethodText(data.deliveryMethod) ?? '',
    orderTypeName: getOrderTypeText(data.orderType) ?? '',
    providerName: data.sellerCompanyName ?? '',
    orderAmount: formatAmount(data.totalAmount) || base.orderAmount,
    buyerFeeAmount: formatAmount(data.buyerFeeAmount) || base.buyerFeeAmount,
    sellerFeeAmount: formatAmount(data.sellerFeeAmount) || base.sellerFeeAmount,
    createTime: data.createTime ?? '',
    userName: data.buyerName ?? '',
    applicationIndustry: data.industryCatName ?? '',
    buyerConnNo: data.buyerConnNo ?? '',
    usagePurpose: data.usage ?? '',
    digitalContractName: contract.contractName ?? '',
    contractCode: contract.contractNo ?? '',
    contractSignTime: contract.signTime ?? '',
    contractValidPeriod: formatPeriod(contract.validStartTime, contract.validEndTime),
    contractValidStart: contract.validStartTime ?? '',
    contractValidEnd: contract.validEndTime ?? '',
    contractName: agreement.agreementName ?? '',
    contractAmount: formatAmount(agreement.agreementAmount) || base.contractAmount,
    contractFileSignTime: agreement.sellerSignTime ?? '',
    contractFileValidPeriod: formatPeriod(agreement.validStartTime, agreement.validEndTime),
    contractFileValidStart: agreement.validStartTime ?? '',
    contractFileValidEnd: agreement.validEndTime ?? '',
    sellerAgreementUrl: agreement.sellerAgreementUrl ?? '',
    sellerAgreementFileName: agreement.sellerFileName ?? '',
    buyerAgreementUrl: agreement.buyerAgreementUrl ?? '',
    buyerAgreementFileName: agreement.buyerFileName ?? '',
    // 支付/服务费凭证：后端已按类型拆好（TraderOrderFileVo），直接读顶级字段
    sellerServiceFeeVoucher: data.sellerServiceFeeVoucher?.fileName ?? '',
    sellerServiceFeeVoucherOssId: data.sellerServiceFeeVoucher?.ossId ?? '',
    buyerServiceFeeVoucher: data.buyerServiceFeeVoucher?.fileName ?? '',
    buyerServiceFeeVoucherOssId: data.buyerServiceFeeVoucher?.ossId ?? '',
    orderPaymentVoucher: data.buyerPaymentVoucher?.fileName ?? '',
    orderPaymentVoucherOssId: data.buyerPaymentVoucher?.ossId ?? '',
    // 审核模式需要用到的审批单列表
    auditBills: data.auditBills || [],
    // 账单支付凭证列表（预付款/按量计费订单）
    billPaymentVoucherList: data.billPaymentVoucherList || [],
    // 付款方式（用于判断是否显示账单支付凭证区块）
    paymentMethod: agreement.paymentMethod ?? ''
  };
};

// 页面信息区块配置：字段变更只维护这里，模板继续复用审核详情页样式。
const detailSections = computed<DetailSection[]>(() => {
  const baseSections = [
    {
      title: '订单基本信息',
      items: [
        { key: 'orderNo', label: '订单编号', value: detail.orderNo },
        { key: 'productName', label: '产品名称', value: detail.productName },
        { key: 'productCode', label: '产品标识', value: detail.productCode },
        { key: 'industry', label: '行业分类', value: detail.industry },
        { key: 'deliveryType', label: '交付方式', value: detail.deliveryType },
        { key: 'orderTypeName', label: '订单类型', value: detail.orderTypeName },
        { key: 'providerName', label: '提供方名称', value: detail.providerName },
        { key: 'orderAmount', label: '订单金额', value: detail.orderAmount, strong: true },
        ...(isExperienceOrder.value
          ? []
          : [
              { key: 'buyerFeeAmount', label: '使用方服务费金额', value: detail.buyerFeeAmount, strong: true },
              { key: 'sellerFeeAmount', label: '提供方服务费金额', value: detail.sellerFeeAmount, strong: true }
            ]),
        { key: 'createTime', label: '创建时间', value: detail.createTime }
      ]
    },
    {
      title: '使用方信息',
      items: [
        { key: 'userName', label: '使用方名称', value: detail.userName },
        { key: 'applicationIndustry', label: '应用行业', value: detail.applicationIndustry },
        { key: 'buyerConnNo', label: '连接器标识', value: detail.buyerConnNo },
        { key: 'usagePurpose', label: '使用目的及方式', value: detail.usagePurpose }
      ]
    },
    ...(isDigitalContractSigned.value
      ? [
          {
            title: '数字合约信息',
            items: [
              { key: 'digitalContractName', label: '数字合约名称', value: detail.digitalContractName },
              { key: 'contractCode', label: '合约标识', value: detail.contractCode },
              { key: 'contractSignTime', label: '合约签订时间', value: detail.contractSignTime, wide: true },
              {
                key: 'contractValidPeriod',
                label: '合约有效期',
                value: detail.contractValidPeriod,
                wide: true,
                range: { start: detail.contractValidStart, end: detail.contractValidEnd }
              }
            ]
          }
        ]
      : [])
  ];

  // 根据审核类型展示不同内容（注意：auditType为大写，如CONTRACT、VOUCHER）
  const isFullPayment = detail.paymentMethod === '1' || detail.paymentMethod === 1;
  const contractSection = {
    title: '合同信息',
    items: [
      { key: 'contractName', label: '合同名称', value: detail.contractName },
      { key: 'contractAmount', label: '合同金额', value: detail.contractAmount, strong: true },
      { key: 'paymentMethod', label: '付款方式', value: getPaymentMethodText(detail.traderOrderAgreementVo?.paymentMethod) },
      ...(isFullPayment
        ? []
        : [
            {
              key: 'billingCycle',
              label: '出账周期',
              value:
                isPrepayment.value && paymentStages.value.length > 0
                  ? `${paymentStages.value.length}期`
                  : getBillingCycleText(detail.traderOrderAgreementVo?.billingCycle),
              stagesLink: isPrepayment.value && paymentStages.value.length > 0
            }
          ]),
      { key: 'contractFileSignTime', label: '卖方签订时间', value: detail.contractFileSignTime, wide: true },
      { key: 'buyerSignTime', label: '买方签订时间', value: detail.traderOrderAgreementVo?.buyerSignTime, wide: true },
      {
        key: 'contractFileValidPeriod',
        label: '合同有效期',
        value: detail.contractFileValidPeriod,
        wide: true,
        range: { start: detail.contractFileValidStart, end: detail.contractFileValidEnd }
      },
      { key: 'sellerAgreementUrl', label: '提供方合同', value: detail.sellerAgreementFileName, file: true },
      { key: 'buyerAgreementUrl', label: '使用方合同', value: detail.buyerAgreementFileName, file: true }
    ]
  };

  const paymentVoucherSection = {
    title: '支付凭证',
    items: [
      ...(!isExperienceOrder.value
        ? [
            { key: 'sellerServiceFeeVoucher', label: '提供方服务费支付凭证', value: detail.sellerServiceFeeVoucher, file: true },
            { key: 'buyerServiceFeeVoucher', label: '使用方服务费支付凭证', value: detail.buyerServiceFeeVoucher, file: true }
          ]
        : []),
      { key: 'orderPaymentVoucher', label: '订单支付凭证', value: detail.orderPaymentVoucher, file: true }
    ]
  };
  const hasPaymentVoucher = [detail.sellerServiceFeeVoucher, detail.buyerServiceFeeVoucher, detail.orderPaymentVoucher].some(
    (value) => value !== undefined && value !== null && String(value).trim() !== ''
  );

  if (currentAuditType.value === 'CONTRACT') {
    if (!isFreeExperienceOrder.value && isAgreementSigned.value) {
      baseSections.push(contractSection);
    }
  } else if (currentAuditType.value === 'VOUCHER') {
    if (!isFreeExperienceOrder.value && isAgreementSigned.value) {
      baseSections.push(contractSection);
    }
    if (hasPaymentVoucher) {
      baseSections.push(paymentVoucherSection);
    }
  } else if (!isAuditMode.value) {
    // 非审核模式：免费体验订单或未签署合同不展示合同信息
    if (!isFreeExperienceOrder.value && isAgreementSigned.value) {
      baseSections.push(contractSection);
    }

    // 全款订单显示支付凭证区块，预付款/按量计费不显示（改为显示账单支付凭证表格）
    if (isFullPayment && hasPaymentVoucher) {
      baseSections.push(paymentVoucherSection);
    }
  }

  return baseSections;
});

const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;

  await withLoading(async () => {
    const { data } = await getDataTradeOrder(id);
    Object.assign(detail, normalizeDetail(data || {}));

    if (!Array.isArray(detail.auditRecords)) {
      detail.auditRecords = [];
    }

    // 在审核模式下，获取当前审核单据信息
    if (isAuditMode.value && route.query.auditBillId) {
      const auditBillId = String(route.query.auditBillId);
      const auditBills = data?.auditBills || [];
      detail.currentAuditBill = auditBills.find((bill: any) => String(bill.id) === auditBillId);
    }

    await loadPrepayPaymentStages();
  }, '正在加载订单详情...').catch((error) => {
    console.error('加载订单详情失败:', error);
    ElMessage.error('加载订单详情失败');
  });
};

const goBack = () => {
  router.back();
};

/** 预付款订单：补充获取分期付款阶段（订单详情接口通常不返回此字段） */
const loadPrepayPaymentStages = async () => {
  const agreement = detail?.traderOrderAgreementVo;
  if (!agreement) return;
  if (String(agreement.paymentMethod ?? '') !== '2') return;
  if (Array.isArray(agreement.paymentStages) && agreement.paymentStages.length > 0) return;

  const orderId = detail.id ?? route.params.id;
  if (!orderId) return;

  try {
    const res = await getAgreementConfirmInfo(orderId as number | string);
    const stages = res?.data?.paymentStages;
    if (Array.isArray(stages) && stages.length > 0) {
      agreement.paymentStages = stages;
    }
  } catch (err) {
    console.warn('获取预付款分期付款阶段失败:', err);
  }
};

const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  activeInfoTooltip.value = target.scrollWidth > target.clientWidth ? key : '';
};

const hideInfoTooltip = () => {
  activeInfoTooltip.value = '';
};

const openDigitalContractDetail = (contractNo: string) => {
  if (!contractNo) {
    ElMessage.warning('合约标识不存在');
    return;
  }
  router.push(`/traOrderManage/digitalContractDetail/${encodeURIComponent(contractNo)}`);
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

// 根据文件项的key获取对应的ossId（用于文件预览）
const getFileUrl = (key: string): string => {
  const urlMap: Record<string, string> = {
    sellerAgreementUrl: detail.sellerAgreementUrl,
    buyerAgreementUrl: detail.buyerAgreementUrl,
    sellerServiceFeeVoucher: detail.sellerServiceFeeVoucherOssId,
    buyerServiceFeeVoucher: detail.buyerServiceFeeVoucherOssId,
    orderPaymentVoucher: detail.orderPaymentVoucherOssId
  };
  return urlMap[key] || '';
};

/**
 * 获取账单凭证文件列表（兼容多种数据格式）
 * @param row - 账单行数据
 * @param fieldPrefix - 字段前缀（如 'sellerServiceFeeVoucher'）
 * @returns 文件对象数组 {ossId, fileName}
 */
const getBillVoucherFiles = (row: any, fieldPrefix: string) => {
  if (!row) return [];

  // 尝试获取 OssIdList 数组字段（如 sellerServiceFeeVoucherOssIdList）
  const ossIdListField = `${fieldPrefix}OssIdList`;
  const ossIdList = row[ossIdListField];

  if (Array.isArray(ossIdList) && ossIdList.length > 0) {
    return ossIdList
      .filter((file) => file && (file.ossId || file.fileUrl))
      .map((file) => ({
        ossId: file.ossId || '',
        fileName: file.fileName || '附件'
      }));
  }

  // 尝试获取单个文件字段（Apifox 标准格式）
  const ossIdField = `${fieldPrefix}OssId`;
  const nameField = `${fieldPrefix}Name`;
  const ossId = row[ossIdField];
  const fileName = row[nameField];

  if (ossId || fileName) {
    return [
      {
        ossId: ossId || '',
        fileName: fileName || '附件'
      }
    ];
  }

  // 兼容带 OssIdFileName 后缀的字段
  const ossIdFileNameField = `${fieldPrefix}OssIdFileName`;
  const altFileName = row[ossIdFileNameField];

  if (ossId || altFileName) {
    return [
      {
        ossId: ossId || '',
        fileName: altFileName || fileName || '附件'
      }
    ];
  }

  return [];
};

const openAuditDialog = (action: AuditAction) => {
  auditDialog.action = action;
  auditForm.auditOpinion = '';
  auditDialog.visible = true;
  auditFormRef.value?.clearValidate();
};

/**
 * 提交审核
 * @description 所有审核（合同审核/凭证审核）统一使用工作流接口
 */
const submitAudit = () => {
  auditFormRef.value?.validate(async (valid) => {
    if (!valid) return;

    alert(`开始审核：currentAuditBill = ${detail.currentAuditBill ? '有值' : 'null'}`);

    // 检查是否有当前审核单据信息
    if (!detail.currentAuditBill) {
      alert('detail.currentAuditBill 是 null，即将报错');
      ElMessage.error('当前订单没有待办任务');
      return;
    }

    const { id: auditId, currentTaskId: taskId } = detail.currentAuditBill;

    if (!auditId || !taskId) {
      alert(`auditId=${auditId}, taskId=${taskId}`);
      ElMessage.error('当前订单没有待办任务');
      return;
    }

    try {
      loading.value = true;

      const baseParams = {
        auditId: String(auditId),
        taskId: String(taskId),
        message: auditForm.auditOpinion || undefined
      };

      if (auditDialog.action === 'approve') {
        await approveAudit(baseParams);
      } else {
        if (!auditForm.auditOpinion) {
          ElMessage.error('驳回时必须填写审批意见');
          return;
        }
        await rejectAudit({
          ...baseParams,
          message: auditForm.auditOpinion
        });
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

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.payment-stages-dialog {
  display: flex;
  flex-direction: column;
  gap: 12px;

  .payment-stage-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 14px 16px;
    background: #f5f7fa;
    border-radius: 4px;
  }

  .stage-cell {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 14px;
    color: #303133;
  }

  .stage-label {
    min-width: 96px;
    color: #606266;
  }

  .stage-cell--time .stage-label {
    min-width: 0;
  }

  .stage-value {
    color: #303133;
  }
}

.detail-page-body {
  .info-row :deep(.el-tooltip__trigger) {
    min-width: 0;
  }
}

.info-item {
  min-width: 0;
  overflow: hidden;
}

.info-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-link {
  min-width: 0;
  // flex: 1;
  max-width: 100%;
  overflow: hidden;
  font-size: 14px;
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
  grid-column: span 1;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.detail-page-footer {
  position: sticky;
  bottom: 0;
  z-index: 10;
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 16px 0;
  // background: #f8f8fc;
  border-top: 1px solid #e4e7ed;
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
  padding: 24px 16px 32px;
  box-sizing: border-box;
}

.bill-voucher-table {
  width: 100%;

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
    align-items: center;
    font-size: 13px;
  }
}

.bill-file-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin: 4px 0;

  &:first-child {
    margin-top: 0;
  }

  &:last-child {
    margin-bottom: 0;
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
