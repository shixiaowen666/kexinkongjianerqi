<!--
  标题：         UploadPaymentPage.vue
  功能：         买方上传支付凭证详情页
  说明：         买方上传服务费和订单支付凭证，支持重新上传并显示驳回原因
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-07-27
  修改记录：
  修改人：       李杰
    -  2026-07-27：创建页面，使用与订单详情页相同的布局风格
-->
<template>
  <div v-loading="loading" class="detail-page-layout upload-payment-page">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，点击逻辑沿用 handleBack） -->
      <BackBar title="上传支付凭证" @click="handleBack" />

      <!-- 订单信息区块 -->
      <div class="section-title">订单信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">订单编号：</span>
              <span class="info-value">{{ orderInfo.orderNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <span class="info-value">{{ orderInfo.productName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提供方/服务方：</span>
              <span class="info-value">{{ orderInfo.sellerCompanyName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">服务费金额：</span>
              <span class="info-value price-text">¥ {{ formatAmount(orderInfo.buyerFeeAmount) }}</span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">订单金额：</span>
              <span class="info-value price-text">¥ {{ formatAmount(orderInfo.totalAmount) }}</span>
            </div>
            <!-- 驳回原因（重新上传时显示在订单信息内） -->
            <div v-if="isReupload && rejectReason" class="info-item">
              <span class="info-label">驳回原因：</span>
              <span class="info-value reject-value">{{ rejectReason }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 上传支付凭证区块 -->
      <div class="section-title">上传支付凭证</div>
      <div class="detail-section upload-section">
        <div class="upload-content-inner">
          <!-- 上传服务费支付凭证（只在全款时显示） -->
          <div v-if="needServiceFee" class="upload-row">
            <div class="upload-label">
              <span v-if="!isServiceFeeZero" class="required-star">*</span>
              上传服务费支付凭证
            </div>
            <div class="upload-content-wrapper">
              <div v-if="isServiceFeeZero" class="service-fee-zero-tip">服务费金额为 0，无需上传服务费凭证。</div>
              <drag-file-upload
                v-else
                v-model="form.serviceFeeOssId"
                :file-name="form.serviceFeeFileName"
                :file-url="form.serviceFeeFileUrl"
                :file-type="['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx']"
                :file-size="10"
                drag-text="点击或将文件拖拽到这里上传"
                @uploaded="handleServiceFeeUploaded"
                @removed="handleServiceFeeRemoved"
              />
            </div>
          </div>

          <!-- 上传订单支付凭证 -->
          <div class="upload-row">
            <div class="upload-label">
              <span class="required-star">*</span>
              上传订单支付凭证
            </div>
            <div class="upload-content-wrapper">
              <drag-file-upload
                v-model="form.orderPayOssId"
                :file-name="form.orderPayFileName"
                :file-url="form.orderPayFileUrl"
                :file-type="['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx']"
                :file-size="10"
                drag-text="点击或将文件拖拽到这里上传"
                @uploaded="handleOrderPayUploaded"
                @removed="handleOrderPayRemoved"
              />
            </div>
          </div>

          <!-- 备注 -->
          <div class="upload-row remark-row">
            <div class="upload-label">备注</div>
            <div class="upload-content-wrapper">
              <el-input
                v-model="form.remark"
                type="textarea"
                :rows="4"
                placeholder="(选填 例如:对公转账，银行流水号:XXXX;或发票已开，请查收等)"
                maxlength="200"
                class="remark-textarea"
              />
              <div class="remark-note">可填写银行流水号、转账备注、发票信息等，方便提供方（卖方）核对</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部操作按钮 -->
    <div class="detail-page-footer">
      <el-button plain type="primary" @click="handleBack">取消</el-button>
      <el-button type="primary" :loading="uploading" @click="handleSubmit">提交上传</el-button>
    </div>
  </div>
</template>

<script setup lang="ts" name="UploadPaymentPage">
import { ref, reactive, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { fetchTraderOrderDetail, normalizeOssId, uploadPaymentVoucher } from '@/api/userCenter/orderManage';
import type { TraderOrderVo } from '@/api/userCenter/orderManage/types';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';
import { BackBar } from '@trustspace/components';

const route = useRoute();
const router = useRouter();
const uploading = ref(false);
const loading = ref(false);
const orderInfo = ref<TraderOrderVo>({} as TraderOrderVo);
const isReupload = ref(false);
const rejectReason = ref('');

// 判断是否需要上传服务费凭证
// 规则：
//  1. 体验订单（orderType=2）一律不需要上传服务费凭证
//  2. 正式订单按 paymentMethod 判断：预付款(2)/按量计费(3) 不需要，其它（含全款1或undefined）需要
const needServiceFee = computed(() => {
  // 体验订单：不管是否有金额，都不需要服务费凭证
  if (String(orderInfo.value.orderType ?? '') === '2') return false;

  const paymentMethod = orderInfo.value.traderOrderAgreementVo?.paymentMethod;
  return paymentMethod !== 2 && paymentMethod !== '2' && paymentMethod !== 3 && paymentMethod !== '3';
});

// 服务费金额是否为 0（为 0 时无需上传服务费凭证，仅提示）
const isServiceFeeZero = computed(() => {
  const amount = Number(orderInfo.value.buyerFeeAmount ?? 0);
  return !Number.isNaN(amount) && amount === 0;
});

const form = reactive({
  serviceFeeOssId: '',
  serviceFeeFileName: '',
  serviceFeeFileUrl: '',
  orderPayOssId: '',
  orderPayFileName: '',
  orderPayFileUrl: '',
  remark: ''
});

// 格式化金额
const formatAmount = (amount?: number) => {
  if (amount === undefined || amount === null) return '0.00';
  return amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// 服务费支付凭证上传成功回调
const handleServiceFeeUploaded = (data: DragFileUploadResult) => {
  form.serviceFeeFileName = data.fileName;
  form.serviceFeeFileUrl = data.url;
};

// 服务费支付凭证删除回调
const handleServiceFeeRemoved = () => {
  form.serviceFeeFileName = '';
  form.serviceFeeFileUrl = '';
};

// 订单支付凭证上传成功回调
const handleOrderPayUploaded = (data: DragFileUploadResult) => {
  form.orderPayFileName = data.fileName;
  form.orderPayFileUrl = data.url;
};

// 订单支付凭证删除回调
const handleOrderPayRemoved = () => {
  form.orderPayFileName = '';
  form.orderPayFileUrl = '';
};

const fillVoucher = (voucher: any, type: 'serviceFee' | 'orderPay') => {
  const ossId = normalizeOssId(voucher?.ossId);
  const fileName = voucher?.fileName || voucher?.originalName || '';
  const fileUrl = voucher?.fileUrl || '';

  if (type === 'serviceFee') {
    form.serviceFeeOssId = ossId;
    form.serviceFeeFileName = fileName;
    form.serviceFeeFileUrl = fileUrl;
  } else {
    form.orderPayOssId = ossId;
    form.orderPayFileName = fileName;
    form.orderPayFileUrl = fileUrl;
  }
};

// 返回上一页
const handleBack = () => {
  router.back();
};

// 提交上传
const handleSubmit = async () => {
  // 校验文件
  if (needServiceFee.value && !isServiceFeeZero.value && !form.serviceFeeOssId) {
    ElMessage.warning('请上传服务费支付凭证');
    return;
  }

  if (!form.orderPayOssId) {
    ElMessage.warning('请上传订单支付凭证');
    return;
  }

  uploading.value = true;
  try {
    // 调用上传接口（文件已上传到OSS，这里只提交ossId）
    const uploadParams: any = {
      paymentOssId: form.orderPayOssId,
      orderId: String(orderInfo.value.orderId),
      orderNo: orderInfo.value.orderNo || '',
      partyRole: 'buyer',
      remark: form.remark || ''
    };

    // 全款时才传服务费凭证
    if (needServiceFee.value && !isServiceFeeZero.value && form.serviceFeeOssId) {
      uploadParams.serviceFeeOssId = form.serviceFeeOssId;
    }

    await uploadPaymentVoucher(uploadParams);

    ElMessage.success('提交成功');
    router.back();
  } catch {
    ElMessage.error('提交失败，请重试');
  } finally {
    uploading.value = false;
  }
};

// 加载订单详情
const loadOrderDetail = async () => {
  const orderId = route.params.id as string;
  if (!orderId) {
    ElMessage.error('订单ID缺失');
    router.back();
    return;
  }

  loading.value = true;
  try {
    const res = await fetchTraderOrderDetail(orderId);
    // 接口返回的数据在data字段中
    orderInfo.value = res.data || res;
    fillVoucher(orderInfo.value.buyerServiceFeeVoucher, 'serviceFee');
    fillVoucher(orderInfo.value.buyerPaymentVoucher, 'orderPay');
    // 回填已提交的备注（从支付凭证中获取，避免与驳回原因混淆）
    form.remark = orderInfo.value.buyerPaymentVoucher?.remark || '';

    // 如果路由query中有paymentMethod参数，使用query中的值覆盖API返回的值
    // 这样可以确保用户重新确认合同信息后，立即使用最新的付款方式
    if (route.query.paymentMethod) {
      if (!orderInfo.value.traderOrderAgreementVo) {
        orderInfo.value.traderOrderAgreementVo = {};
      }
      orderInfo.value.traderOrderAgreementVo.paymentMethod = route.query.paymentMethod as string;
    }

    // 判断是否为重新上传
    isReupload.value = route.query.reupload === 'true';
    if (isReupload.value) {
      rejectReason.value = orderInfo.value.remark || '';
    }
  } catch {
    ElMessage.error('获取订单详情失败');
    router.back();
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadOrderDetail();
});
</script>

<style lang="scss" scoped>
// .upload-payment-page {
//   background: #f8f8fc;
// }

// 区块标题
.section-title {
  position: relative;
  padding-left: 14px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #333333;
  line-height: 24px;
  text-align: left;
  margin: 24px 0 12px 0;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 14px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }

  .required-star {
    color: #f53f3f;
    margin-right: 4px;
  }
}

// 详情区块
.detail-section {
  background-color: #ffffff;
  border-radius: 4px;
  padding: 24px;
  margin-bottom: 16px;
}

// 信息面板
.info-panel {
  .info-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 16px;

    &:last-child {
      margin-bottom: 0;
    }

    .info-item {
      display: flex;

      &.full-width-item {
        grid-column: span 4;
      }

      .info-label {
        font-family:
          Alibaba PuHuiTi 3,
          Alibaba PuHuiTi 30;
        font-weight: normal;
        font-size: 14px;
        color: #333333;
        line-height: 22px;
        text-align: left;
        flex: none;
      }

      .info-value {
        font-family:
          Alibaba PuHuiTi 3,
          Alibaba PuHuiTi 30;
        font-weight: normal;
        font-size: 14px;
        color: #262626;
        line-height: 22px;
        text-align: left;
        flex: 1;

        &.price-text {
          color: #177fff;
          font-weight: 500;
        }

        &.reject-value {
          color: #d83437;
        }
      }
    }
  }
}

// 上传区域
.upload-section {
  .upload-content-inner {
    max-width: 900px;
    margin: 0 auto;
  }

  .upload-row {
    display: flex;
    align-items: flex-start;
    margin-bottom: 24px;

    &:last-child {
      margin-bottom: 0;
    }

    &.remark-row {
      .upload-content-wrapper {
        .remark-textarea {
          :deep(.el-textarea__inner) {
            width: 645px;
            height: 88px;
            background-color: #fafafa;
            border: 1px solid #dddbd8;
            border-radius: 6px;
            font-family:
              Alibaba PuHuiTi 3,
              Alibaba PuHuiTi 30;
            font-weight: normal;
            font-size: 14px;
            color: #999999;
            line-height: 22px;
            font-style: normal;
            text-transform: none;

            &:focus {
              border-color: #409eff;
            }

            &::placeholder {
              font-family:
                Alibaba PuHuiTi 3,
                Alibaba PuHuiTi 30;
              font-weight: normal;
              font-size: 14px;
              color: #999999;
              line-height: 22px;
              font-style: normal;
              text-transform: none;
            }
          }
        }

        .remark-note {
          font-family:
            Alibaba PuHuiTi 3,
            Alibaba PuHuiTi 30;
          font-weight: normal;
          font-size: 14px;
          color: #999999;
          line-height: 22px;
          font-style: normal;
          text-transform: none;
          margin-top: 8px;
        }
      }
    }
  }

  .upload-label {
    width: 160px;
    flex-shrink: 0;
    padding-top: 12px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #333333;
    line-height: 22px;
    text-align: right;
    padding-right: 16px;

    .required-star {
      color: #f53f3f;
      margin-right: 4px;
    }
  }

  .upload-content-wrapper {
    flex: 1;
    min-width: 0;
    max-width: 645px;

    :deep(.drag-file-upload) {
      max-width: 645px;
    }

    .service-fee-zero-tip {
      max-width: 645px;
      min-height: 132px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f5f7fa;
      border-radius: 4px;
      color: #909399;
      font-size: 14px;
    }
  }
}
</style>
