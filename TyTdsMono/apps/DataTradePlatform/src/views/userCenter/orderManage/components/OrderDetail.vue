<!--
  标题：OrderDetail.vue
  功能：订单详情页（买方视角）
  说明：展示订单基本信息、使用方信息、数字合约信息、合同信息、支付凭证
  当前版本：1.4
  开发信息：Created by 李杰 2026-06-11
  修改人：沈鑫
  修改记录：
    - 2026-06-26：适配订单内容，新增4个业务区块
    - 2026-07-15：对接订单详情接口，使用真实数据
    - 2026-07-23：使用通用Loading组件
    - 2026-07-28：统一买方和卖方订单详情页面样式和字段显示
    - 2026-09-17：按新闻中心详情样式改为白底容器 + 浅灰标题条
    - 2026-10-22：合同与凭证文件名去掉回形针小图标
    - 2026-11-09：合约/合同有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 formatValidityPeriod/formatDateOnly
-->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 handleBack） -->
      <BackBar @click="handleBack" />
      <div v-loading="loading" class="detail-card">
        <!-- 订单基本信息 -->
        <div class="card-title">订单基本信息</div>
        <div class="info-panel">
          <div class="info-rows">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">订单编号：</span>
                <span class="info-value">{{ detail.orderNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品名称：</span>
                <span class="info-value">{{ detail.productName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品标识：</span>
                <span class="info-link">{{ detail.productNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">行业分类：</span>
                <span class="info-value">{{ detail.industryCatName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">交付方式：</span>
                <span class="info-value">{{ getDeliveryMethodText(detail.deliveryMethod) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">订单类型：</span>
                <span class="info-value">{{ getOrderTypeText(detail.orderType) || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">提供方名称：</span>
                <span class="info-value">{{ detail.sellerCompanyName || detail.buyerName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">订单金额：</span>
                <span class="info-value amount">{{ formatAmount(detail.totalAmount) }}</span>
              </div>
              <div v-if="!isExperienceOrder" class="info-item">
                <span class="info-label">服务费金额：</span>
                <span class="info-value amount">{{ formatAmount(detail.buyerFeeAmount) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">创建时间：</span>
                <span class="info-value">{{ detail.createTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 使用方信息 -->
        <div class="card-title">使用方信息</div>
        <div class="info-panel">
          <div class="info-rows">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">使用方名称：</span>
                <span class="info-value">{{ detail.buyerName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">应用行业：</span>
                <span class="info-value">{{ detail.industryCatName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">连接器标识：</span>
                <span class="info-value">{{ detail.buyerConnNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">使用目的及方式：</span>
                <el-tooltip :content="detail.usage || '无'" placement="top-start" :disabled="!detail.usage">
                  <span class="info-value ellipsis-text">{{ detail.usage || '无' }}</span>
                </el-tooltip>
              </div>
            </div>
          </div>
        </div>

        <!-- 数字合约信息 -->
        <template v-if="isDigitalContractSigned">
          <div class="card-title">数字合约信息</div>
          <div class="info-panel">
            <div class="info-rows">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">数字合约名称：</span>
                  <span class="info-value">{{ detail.traderOrderContractVo?.contractName || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">合约标识：</span>
                  <el-link
                    v-if="detail.traderOrderContractVo?.contractNo"
                    class="info-link"
                    type="primary"
                    :underline="false"
                    @click="openDigitalContractDetail(detail.traderOrderContractVo.contractNo)"
                  >
                    {{ detail.traderOrderContractVo.contractNo }}
                  </el-link>
                  <span v-else class="info-value">{{ detail.traderOrderContractVo?.contractNo || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">合约签订时间：</span>
                  <el-tooltip
                    :content="detail.traderOrderContractVo?.signTime || '无'"
                    placement="top"
                    :disabled="!detail.traderOrderContractVo?.signTime"
                  >
                    <span class="info-value">{{ detail.traderOrderContractVo?.signTime || '无' }}</span>
                  </el-tooltip>
                </div>
                <div class="info-item">
                  <span class="info-label">合约有效期：</span>
                  <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                  <TimeRangeText
                    class="info-value"
                    :start="detail.traderOrderContractVo?.validStartTime ?? ''"
                    :end="detail.traderOrderContractVo?.validEndTime ?? ''"
                    placeholder="无"
                  />
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 合同信息 -->
        <template v-if="!isFreeExperienceOrder && isAgreementSigned">
          <div class="card-title">合同信息</div>
          <div class="info-panel">
            <div class="info-rows">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">合同名称：</span>
                  <span class="info-value">{{ detail.traderOrderAgreementVo?.agreementName || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">合同编号：</span>
                  <span class="info-value">{{ detail.traderOrderAgreementVo?.agreementNo || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">合同金额：</span>
                  <span class="info-value amount">{{ formatAmount(detail.traderOrderAgreementVo?.agreementAmount) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">付款方式：</span>
                  <span class="info-value">{{ getPaymentMethodText(detail.traderOrderAgreementVo?.paymentMethod) }}</span>
                </div>
                <div v-if="!isFullPayment" class="info-item">
                  <span class="info-label">出账周期：</span>
                  <template v-if="isPrepayment && paymentStages.length > 0">
                    <el-link type="primary" :underline="false" @click="paymentStagesVisible = true">{{ paymentStages.length }}期</el-link>
                  </template>
                  <span v-else class="info-value">{{ getBillingCycleText(detail.traderOrderAgreementVo?.billingCycle) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">卖方签订时间：</span>
                  <el-tooltip
                    :content="detail.traderOrderAgreementVo?.sellerSignTime || '无'"
                    placement="top"
                    :disabled="!detail.traderOrderAgreementVo?.sellerSignTime"
                  >
                    <span class="info-value">{{ detail.traderOrderAgreementVo?.sellerSignTime || '无' }}</span>
                  </el-tooltip>
                </div>
                <div class="info-item">
                  <span class="info-label">买方签订时间：</span>
                  <el-tooltip
                    :content="detail.traderOrderAgreementVo?.buyerSignTime || '无'"
                    placement="top"
                    :disabled="!detail.traderOrderAgreementVo?.buyerSignTime"
                  >
                    <span class="info-value">{{ detail.traderOrderAgreementVo?.buyerSignTime || '无' }}</span>
                  </el-tooltip>
                </div>
                <div class="info-item">
                  <span class="info-label">合同有效期：</span>
                  <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                  <TimeRangeText
                    class="info-value"
                    :start="detail.traderOrderAgreementVo?.validStartTime ?? ''"
                    :end="detail.traderOrderAgreementVo?.validEndTime ?? ''"
                    placeholder="无"
                  />
                </div>
                <div v-if="detail.traderOrderAgreementVo?.sellerAgreementUrl" class="info-item">
                  <span class="info-label">提供方合同文件：</span>
                  <el-link
                    type="primary"
                    :underline="false"
                    class="info-link file-link"
                    @click="previewFile(detail.traderOrderAgreementVo.sellerAgreementUrl, detail.traderOrderAgreementVo.sellerFileName)"
                  >
                    {{ detail.traderOrderAgreementVo.sellerFileName || '查看文件' }}
                  </el-link>
                </div>
                <div v-if="detail.traderOrderAgreementVo?.buyerAgreementUrl" class="info-item">
                  <span class="info-label">使用方合同文件：</span>
                  <el-link
                    type="primary"
                    :underline="false"
                    class="info-link file-link"
                    @click="previewFile(detail.traderOrderAgreementVo.buyerAgreementUrl, detail.traderOrderAgreementVo.buyerFileName)"
                  >
                    {{ detail.traderOrderAgreementVo.buyerFileName || '查看文件' }}
                  </el-link>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 支付凭证 -->
        <template v-if="(!isExperienceOrder && buyerServiceFeeFile) || orderPaymentFile">
          <div class="card-title">支付凭证</div>
          <div class="info-panel">
            <div class="info-rows">
              <div class="info-row">
                <div v-if="!isExperienceOrder && buyerServiceFeeFile" class="info-item info-item-three">
                  <span class="info-label">服务费支付凭证：</span>
                  <el-link
                    type="primary"
                    :underline="false"
                    class="info-link file-link"
                    @click="
                      previewFile(
                        buyerServiceFeeFile.fileUrl || String(buyerServiceFeeFile.ossId || ''),
                        buyerServiceFeeFile.originalName || buyerServiceFeeFile.fileName
                      )
                    "
                  >
                    {{ buyerServiceFeeFile.originalName || buyerServiceFeeFile.fileName || '查看文件' }}
                  </el-link>
                </div>
                <div v-if="orderPaymentFile" class="info-item info-item-three">
                  <span class="info-label">订单支付凭证：</span>
                  <el-link
                    type="primary"
                    :underline="false"
                    class="info-link file-link"
                    @click="
                      previewFile(
                        orderPaymentFile.fileUrl || String(orderPaymentFile.ossId || ''),
                        orderPaymentFile.originalName || orderPaymentFile.fileName
                      )
                    "
                  >
                    {{ orderPaymentFile.originalName || orderPaymentFile.fileName || '查看文件' }}
                  </el-link>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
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
    </div>
  </div>
</template>

<script setup lang="ts" name="BuyerOrderDetail">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { fetchTraderOrderDetail } from '@/api/userCenter/orderManage';
import { getAgreementConfirmInfo } from '@/api/dataManagement/orderManagement';
import type { TraderOrderVo } from '@/api/userCenter/orderManage/types';
import { useLoading } from '@/composables/useLoading';
import { useOrderDict } from '@/composables/useOrderDict';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';

const route = useRoute();
const router = useRouter();
const { loading, withLoading } = useLoading();
const { getDeliveryMethodText, getOrderTypeText, getPaymentMethodText, getBillingCycleText } = useOrderDict();

const isExperienceOrder = computed(() => String(detail.value.orderType ?? '') === '2');
const isFullPayment = computed(() => getPaymentMethodText(detail.value?.traderOrderAgreementVo?.paymentMethod)?.includes('全款') || false);
const isPrepayment = computed(() => String(detail.value?.traderOrderAgreementVo?.paymentMethod ?? '') === '2');
const paymentStages = computed(() => {
  const stages = detail.value?.traderOrderAgreementVo?.paymentStages;
  return Array.isArray(stages) ? stages : [];
});
const paymentStagesVisible = ref(false);
const getPaymentStageLabel = (index: number) => (index === 0 ? '首付款金额' : `第${index + 1}笔付款金额`);
const isDigitalContractSigned = computed(() => Boolean(detail.value.traderOrderContractVo?.signTime));
const isAgreementSigned = computed(() => {
  const agreement = detail.value.traderOrderAgreementVo;
  if (!agreement) return false;
  return ['1', '2'].includes(String(agreement.status)) || Boolean(agreement.buyerSignTime && agreement.sellerSignTime);
});
const isFreeExperienceOrder = computed(() => {
  if (!isExperienceOrder.value) return false;
  const amount = Number(detail.value.totalAmount);
  return !Number.isFinite(amount) || amount <= 0;
});

// 文件预览相关状态
const previewVisible = ref(false);
const previewOssId = ref<string | number>('');
const previewFileUrl = ref('');
const previewFileName = ref('');

const detail = ref<TraderOrderVo>({
  orderId: 0,
  orderNo: '',
  productName: '',
  productNo: '',
  industryCatName: '',
  deliveryMethod: 0,
  buyerName: '',
  buyerConnNo: '',
  totalAmount: 0,
  buyerFeeAmount: 0,
  orderStatus: 0,
  createTime: '',
  usage: '',
  validStartTime: '',
  validEndTime: '',
  traderOrderContractVo: undefined,
  traderOrderAgreementVo: undefined,
  traderOrderFileVoList: []
});

// 从文件列表中兼容获取当前凭证，避免接口未拆分顶层字段时详情为空
const findCurrentFile = (fileTypes: string[]) =>
  detail.value.traderOrderFileVoList?.find((file) => fileTypes.includes(file.fileType) && file.isCurrent !== '0') ||
  detail.value.traderOrderFileVoList?.find((file) => fileTypes.includes(file.fileType));

// 买方服务费支付凭证：优先使用 OpenAPI 拆好的顶级字段
const buyerServiceFeeFile = computed(() => detail.value.buyerServiceFeeVoucher || findCurrentFile(['service_fee_buyer']));

// 订单支付凭证：订单由买方提交，兼容 payment_buyer/payment 历史文件类型
const orderPaymentFile = computed(() => detail.value.buyerPaymentVoucher || findCurrentFile(['payment_buyer', 'payment']));

// 格式化金额（单位：元）
const formatAmount = (amount?: number) => {
  if (amount === undefined || amount === null) return '无';
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const openDigitalContractDetail = (contractNo: string) => {
  if (!contractNo) {
    ElMessage.warning('合约标识不存在');
    return;
  }
  router.push(`/digitalContractDetail/${encodeURIComponent(contractNo)}`);
};

const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) {
    ElMessage.error('订单ID不存在');
    return;
  }

  await withLoading(async () => {
    try {
      const res = await fetchTraderOrderDetail(id, '0'); // 0表示买方
      detail.value = res.data || res;
      await loadPrepayPaymentStages('BuyerUser');
    } catch (err) {
      console.error('获取订单详情失败:', err);
      ElMessage.error('获取订单详情失败');
    }
  }, '加载订单详情...');
};

const handleBack = () => {
  router.back();
};

/** 预付款订单：补充获取分期付款阶段（订单详情接口通常不返回此字段） */
const loadPrepayPaymentStages = async (clientRole: 'BuyerUser' | 'MerchantUser') => {
  const agreement = detail.value?.traderOrderAgreementVo;
  if (!agreement) return;
  if (String(agreement.paymentMethod ?? '') !== '2') return;
  if (Array.isArray(agreement.paymentStages) && agreement.paymentStages.length > 0) return;

  const orderId = detail.value?.orderId ?? route.params.id;
  if (!orderId) return;

  try {
    const res = await getAgreementConfirmInfo(orderId as number | string, clientRole);
    const stages = res?.data?.paymentStages;
    if (Array.isArray(stages) && stages.length > 0) {
      agreement.paymentStages = stages;
    }
  } catch (err) {
    console.warn('获取预付款分期付款阶段失败:', err);
  }
};

const previewFile = (fileSource?: string, fileName?: string) => {
  if (!fileSource) {
    ElMessage.warning('文件不存在');
    return;
  }

  // 判断 fileSource 是 URL 还是 OSS ID
  // 如果是 URL（包含 http:// 或 https:// 或 //），则使用 fileUrl
  // 否则使用 ossId
  const isUrl = fileSource.startsWith('http://') || fileSource.startsWith('https://') || fileSource.startsWith('//');

  if (isUrl) {
    // 使用 URL 预览
    previewFileUrl.value = fileSource;
    previewOssId.value = '';
  } else {
    // 使用 OSS ID 预览
    previewOssId.value = fileSource;
    previewFileUrl.value = '';
  }

  previewFileName.value = fileName || '文件预览';
  previewVisible.value = true;
};

onMounted(() => {
  getDetail();
});
</script>

<style scoped lang="scss">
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

/* detail-card / card-title / info-panel / info-row / info-item / info-label 的基础样式
   已由公共类提供（assets/styles/index.scss 中 .detail-page-layout .detail-page-body > .detail-card），
   与平台方详情页统一；此处只保留本页特有样式 */
.info-item {
  min-width: 0;
  overflow: hidden;
}

/* 字段名不换行、字段值超长省略 */
.info-label {
  white-space: nowrap;
}

.info-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-link {
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.file-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: calc(100% - 120px);
  }
}

/* 使用目的及方式 - ellipsis样式 */
.ellipsis-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 订单详情tooltip样式 - 支持长文本换行显示 */
:deep(.el-tooltip__popper) {
  max-width: 500px !important;
  word-wrap: break-word;
  word-break: break-all;
  white-space: normal;
  line-height: 1.5;
}
</style>
