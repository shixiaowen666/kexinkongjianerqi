<!--
  标题：         SignContract.vue
  功能：         签订合同页面
  当前版本：     1.4
  创建信息：     Created by 李杰 on 2026-06-11
  修改记录：
  修改人：       沈鑫
    - 2026-07-18：李杰 - 对接合同上传接口
    -  2026-11-02：签署口径对齐：「合同正文预览」改为「合同签署记录」；线下合同双方面板启用 sign-mode（待签署/已签署、重新签署、签署合同）；页面提示由「上传」改为「签署」；「签署记录」模块暂时隐藏（SHOW_SIGN_RECORD 开关）
    -  2026-11-09：有效期/合约有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 formatValidPeriod
-->
<script setup lang="ts" name="SignContract">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import VuePdfEmbed from 'vue-pdf-embed'; // 引入 PDF 组件
import Signature from './Signature.vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { uploadAgreement, serviceFeeChangeCheck } from '@/api/userCenter/orderManage/agreement';
import { uploadFile } from '@/api/common/upload';
import { getMerchantContractAgreementDetail } from '@/api/dataManagement/contractManage/contractList';
import { fetchSellerOrderDetail } from '@/api/merchantCenter/orderManage';
import { getAgreementConfirmInfo } from '@/api/dataManagement/orderManagement';
import type { TraderOrderVo } from '@/api/userCenter/orderManage/types';
import { useOrderDict } from '@/composables/useOrderDict';
import offlinePartyContractPanel from '@/views/merchantCenter/contractManage/contractList/components/offlinePartyContractPanel.vue';
import TradeAgreementDialog from '@/components/TradeAgreementDialog/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';

const route = useRoute();
const router = useRouter();
const { getPaymentMethodText, getBillingCycleText, getPaymentMethodOptions } = useOrderDict();

const pdfSource = ref<string>('/设计规范确认版-浅色.pdf');
const signatureRef = ref();
const uploading = ref(false);
const selectedFile = ref<File | null>(null);
const selectedFileName = ref<string>(''); // 选中的文件名
const selectedFilePreviewUrl = ref<string>(''); // 上传到 OSS 后的可预览 URL
const selectedFileType = ref<string>(''); // 选中文件的 MIME 类型
const selectedFileOssId = ref<string>(''); // 上传到 OSS 后的 ossId（用于 FileViewer 鉴权预览）
const previewUploading = ref(false); // 选择文件后正在上传到 OSS 生成预览地址
const orderDetail = ref<TraderOrderVo | null>(null);
const tradeAgreementVisible = ref(String(route.query.showTradeAgreement || '') === '1');
const sellerUploadRef = ref(); // 隐藏的文件上传ref

/** 签署记录模块显隐开关：产品要求暂时隐藏，恢复展示时改为 true 即可（TODO(沈鑫)：确认最终方案后删除该开关） */
const SHOW_SIGN_RECORD = false;

// 从路由获取订单ID和合同信息
const orderId = route.query.orderId as string;
const contractAmountFromQuery = route.query.contractAmount as string; // 从URL获取合同金额
const contractPeriodStart = route.query.contractPeriodStart as string; // 从URL获取有效期开始
const contractPeriodEnd = route.query.contractPeriodEnd as string; // 从URL获取有效期结束

/** 卖方联系方式 */
const sellerContact = computed(() => orderDetail.value?.sellerPhone || '');

/** 买方联系方式 */
const buyerContact = computed(() => orderDetail.value?.buyerPhone || '');

/** 合同金额：优先从traderOrderAgreementVo读取，其次从URL参数读取 */
const contractAmount = computed(() => {
  if (orderDetail.value?.traderOrderAgreementVo?.agreementAmount) {
    return orderDetail.value.traderOrderAgreementVo.agreementAmount;
  }
  return contractAmountFromQuery ? Number(contractAmountFromQuery) : undefined;
});

/** 合同有效期：优先从traderOrderAgreementVo读取，其次从URL参数组合 */
const contractValidPeriod = computed(() => {
  const agreement = orderDetail.value?.traderOrderAgreementVo;
  if (agreement?.validStartTime && agreement?.validEndTime) {
    return {
      validStartTime: agreement.validStartTime,
      validEndTime: agreement.validEndTime
    };
  }
  // 从URL参数读取
  if (contractPeriodStart && contractPeriodEnd) {
    return {
      validStartTime: `${contractPeriodStart} 00:00:00`,
      validEndTime: `${contractPeriodEnd} 23:59:59`
    };
  }
  return undefined;
});

/** 卖方文件名：优先显示已上传的文件名，其次显示选中但未提交的文件名 */
const sellerFileName = computed(() => {
  if (orderDetail.value?.traderOrderAgreementVo?.sellerFileName) {
    return orderDetail.value.traderOrderAgreementVo.sellerFileName;
  }
  return selectedFileName.value || '';
});

/** 卖方文件URL：优先显示选中文件的本地预览URL，其次显示已上传的服务器URL */
const sellerFileUrl = computed(() => {
  if (selectedFilePreviewUrl.value) {
    return selectedFilePreviewUrl.value;
  }
  return orderDetail.value?.traderOrderAgreementVo?.sellerAgreementUrl || '';
});

/** 卖方文件类型（用于本地预览判断） */
const sellerFileType = computed(() => {
  if (selectedFileType.value) {
    return selectedFileType.value;
  }
  return '';
});

/** 卖方文件 OSS ID：优先本次选中的临时 ossId，其次订单中已提交的 ossId */
const sellerOssId = computed(() => selectedFileOssId.value || orderDetail.value?.traderOrderAgreementVo?.sellerAgreementOssId || '');

/** 订单详情可能只返回合同 URL，补充合同详情接口获取可提交的卖方 OSS ID。 */
const loadSellerAgreementOssId = async () => {
  const agreement = orderDetail.value?.traderOrderAgreementVo;
  if (!agreement?.id || agreement.sellerAgreementOssId || !agreement.sellerAgreementUrl) return;

  try {
    const res = await getMerchantContractAgreementDetail(agreement.id);
    const sellerAgreementOssId = res?.data?.sellerAgreementOssId;
    if (sellerAgreementOssId) {
      agreement.sellerAgreementOssId = sellerAgreementOssId;
    }
  } catch (error) {
    console.warn('获取卖方合同 OSS ID 失败:', error);
  }
};

/** 预付款订单：补充获取分期付款阶段（订单详情接口通常不返回此字段） */
const loadPrepayPaymentStages = async (clientRole: 'BuyerUser' | 'MerchantUser') => {
  const agreement = orderDetail.value?.traderOrderAgreementVo;
  if (!agreement) return;
  if (String(agreement.paymentMethod ?? '') !== '2') return;
  if (Array.isArray(agreement.paymentStages) && agreement.paymentStages.length > 0) return;

  const targetOrderId = orderDetail.value?.orderId ?? orderId;
  if (!targetOrderId) return;

  try {
    const res = await getAgreementConfirmInfo(targetOrderId as number | string, clientRole);
    const stages = res?.data?.paymentStages;
    if (Array.isArray(stages) && stages.length > 0) {
      agreement.paymentStages = stages;
    }
  } catch (error) {
    console.warn('获取预付款分期付款阶段失败:', error);
  }
};

/**
 * 获取订单详情
 */
const fetchOrderDetail = async () => {
  if (!orderId) {
    ElMessage.error('订单ID不存在');
    return;
  }

  try {
    const res = await fetchSellerOrderDetail(orderId);
    orderDetail.value = res.data;

    // 如果路由query中有paymentMethod参数，使用query中的值覆盖API返回的值
    if (route.query.paymentMethod) {
      if (!orderDetail.value.traderOrderAgreementVo) {
        orderDetail.value.traderOrderAgreementVo = {};
      }
      orderDetail.value.traderOrderAgreementVo.paymentMethod = route.query.paymentMethod as string;
    }

    // 如果路由query中有billingCycle参数，使用query中的值覆盖API返回的值
    if (route.query.billingCycle) {
      if (!orderDetail.value.traderOrderAgreementVo) {
        orderDetail.value.traderOrderAgreementVo = {};
      }
      orderDetail.value.traderOrderAgreementVo.billingCycle = route.query.billingCycle as string;
    }

    // 如果是全款，清空出账周期
    const paymentMethodFromQuery = route.query.paymentMethod as string;
    if (paymentMethodFromQuery) {
      const selectedOption = paymentMethodOptions.value.find((item) => item.value === paymentMethodFromQuery);
      // 如果付款方式标签包含"全款"，清空出账周期
      if (selectedOption?.label?.includes('全款')) {
        if (orderDetail.value.traderOrderAgreementVo) {
          orderDetail.value.traderOrderAgreementVo.billingCycle = '';
        }
      }
    }

    await loadSellerAgreementOssId();
    await loadPrepayPaymentStages('MerchantUser');
  } catch (error) {
    console.error('获取订单详情失败:', error);
    ElMessage.error('获取订单详情失败');
  }
};

// 获取付款方式选项（用于判断是否为全款）
const paymentMethodOptions = computed(() => getPaymentMethodOptions());
const isFullPayment = computed(() => {
  const pm = orderDetail.value?.traderOrderAgreementVo?.paymentMethod;
  const selectedOption = paymentMethodOptions.value.find((item) => item.value === pm);
  return selectedOption?.label?.includes('全款') || false;
});

/** 是否为预付款付款方式 */
const isPrepayment = computed(() => String(orderDetail.value?.traderOrderAgreementVo?.paymentMethod ?? '') === '2');

/** 付款阶段列表（预付款分期） */
const paymentStages = computed(() => {
  const stages = orderDetail.value?.traderOrderAgreementVo?.paymentStages;
  return Array.isArray(stages) ? stages : [];
});

/** 付款阶段详情弹框显隐 */
const paymentStagesVisible = ref(false);

/** 付款阶段标签：首付款、第 N 笔付款 */
const getPaymentStageLabel = (index: number) => {
  if (index === 0) return '首付款金额';
  return `第${index + 1}笔付款金额`;
};

/**
 * 跳转到数字合约详情页面
 */
const openDigitalContractDetail = (contractNo: string) => {
  if (!contractNo) {
    ElMessage.warning('合约标识不存在');
    return;
  }
  router.push(`/merOrderManage/digitalContractDetail/${encodeURIComponent(contractNo)}`);
};

/**
 * 获取签署方式文本
 */
const getSignTypeText = (signType?: string) => {
  if (!signType) return '无';
  return signType === '1' ? '线上合同' : '线下合同';
};

/**
 * 格式化金额
 */
const formatAmount = (amount?: number) => {
  if (!amount && amount !== 0) return '无';
  return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * 格式化日期
 */
const formatDate = (date?: string) => {
  if (!date) return '无';
  return date.split(' ')[0]; // 只显示日期部分
};

/**
 * 获取签署状态文本
 */
const getSignStatusText = (role: 'buyer' | 'seller') => {
  if (!orderDetail.value?.traderOrderAgreementVo) return '待签署';
  const agreement = orderDetail.value.traderOrderAgreementVo;
  if (role === 'buyer') {
    return agreement.buyerSignTime ? '已签署' : '待签署';
  } else {
    return agreement.sellerSignTime ? '已签署' : '待签署';
  }
};

/**
 * 获取签署状态类型
 */
const getSignStatusType = (role: 'buyer' | 'seller'): 'success' | 'warning' => {
  if (!orderDetail.value?.traderOrderAgreementVo) return 'warning';
  const agreement = orderDetail.value.traderOrderAgreementVo;
  if (role === 'buyer') {
    return agreement.buyerSignTime ? 'success' : 'warning';
  } else {
    return agreement.sellerSignTime ? 'success' : 'warning';
  }
};

/**
 * 处理上传按钮点击（从offlinePartyContractPanel触发）
 */
const handleUploadClick = () => {
  // 触发el-upload组件的文件选择
  const uploadComponent = sellerUploadRef.value;
  if (uploadComponent && uploadComponent.$el) {
    const input = uploadComponent.$el.querySelector('input[type="file"]');
    if (input) {
      input.click();
    }
  }
};

/**
 * 清空本次选择产生的临时状态
 */
const resetSelectedFile = () => {
  selectedFile.value = null;
  selectedFileName.value = '';
  selectedFilePreviewUrl.value = '';
  selectedFileType.value = '';
  selectedFileOssId.value = '';
};

/**
 * 处理删除文件
 */
const handleDeleteFile = () => {
  // 如果是本次选择的文件（尚未提交到订单），直接清除本地状态即可
  if (selectedFileName.value) {
    resetSelectedFile();
    ElMessage.success('已清除选择的文件');
    return;
  }

  // 已签署到订单的文件删除需要后端接口支持
  ElMessage.info('删除已签署文件功能需要后端接口支持');
};

/**
 * 文件上传处理
 * 说明：为了让 FileViewer 能正确识别后缀并渲染预览，选中文件后先上传到 OSS 拿到
 *      服务端 URL（带后缀）和 ossId 作为预览来源；本地 blob URL 缺少后缀，
 *      FileViewer 会走 FallbackViewer 无法预览
 */
const handleFileUpload = async (file: any) => {
  // 文件类型验证
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/msword', // .doc
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' // .docx
  ];
  if (!allowedTypes.includes(file.raw.type)) {
    ElMessage.error('只支持上传 PDF、JPG、PNG、WORD 格式的文件');
    return;
  }

  // 文件大小验证（10MB）
  const maxSize = 10 * 1024 * 1024;
  if (file.raw.size > maxSize) {
    ElMessage.error('文件大小不能超过 10MB');
    return;
  }

  // 先记录本地信息，再上传到 OSS 获取可预览地址
  selectedFile.value = file.raw;
  selectedFileName.value = file.name;
  selectedFileType.value = file.raw.type;

  previewUploading.value = true;
  try {
    const uploadRes = await uploadFile(file.raw);
    selectedFilePreviewUrl.value = uploadRes.url || '';
    selectedFileOssId.value = uploadRes.ossId || '';
    if (uploadRes.fileName) {
      selectedFileName.value = uploadRes.fileName;
    }
    ElMessage.success('文件已就绪，可预览。请点击提交按钮完成签署');
  } catch (err) {
    console.error('文件预览上传失败:', err);
    ElMessage.error('文件预览生成失败，请重试');
    resetSelectedFile();
  } finally {
    previewUploading.value = false;
  }
};

// 处理 PDF 加载错误
const handlePdfError = (e: any) => {
  console.error('PDF 加载失败:', e);
};

// 处理 PDF 加载完成
const handlePdfLoaded = () => {
  console.log('PDF 加载完成');
};

// 撤销
const handleCancel = () => {
  router.back();
};

// 提交
const handleSubmit = async () => {
  const submitOssId = sellerOssId.value;
  if (!submitOssId) {
    ElMessage.warning('请先选择要签署的合同文件');
    return;
  }

  if (!orderDetail.value) {
    ElMessage.error('订单信息不存在');
    return;
  }

  uploading.value = true;
  try {
    if (!submitOssId) {
      ElMessage.warning('文件尚未准备好，请稍候重试');
      uploading.value = false;
      return;
    }

    // 前置校验：是否存在在途服务费调整流程
    try {
      const checkRes = await serviceFeeChangeCheck(orderDetail.value.orderId.toString(), 'seller');
      if (checkRes?.data?.needConfirm) {
        try {
          await ElMessageBox.confirm('当前存在在途的服务费调整流程，继续签署将作废该流程，是否继续？', '提示', {
            confirmButtonText: '继续',
            cancelButtonText: '取消',
            type: 'warning'
          });
        } catch {
          // 用户取消，终止提交
          uploading.value = false;
          return;
        }
      }
    } catch (checkErr) {
      console.error('服务费调整流程校验失败:', checkErr);
      uploading.value = false;
      return;
    }

    await uploadAgreement({
      ossId: submitOssId,
      orderId: orderDetail.value.orderId.toString(),
      orderNo: orderDetail.value.orderNo,
      partyRole: 'seller'
    });

    ElMessage.success('合同签署成功');

    resetSelectedFile();

    // 刷新订单详情以显示最新状态
    await fetchOrderDetail();

    // 上传成功后返回上一页
    router.back();
  } catch (error) {
    console.error('签署失败:', error);
    ElMessage.error('签署失败，请重试');
  } finally {
    uploading.value = false;
  }
};

// 打开签名弹窗
const openSignature = () => {
  signatureRef.value.open();
};

// 组件挂载时获取订单详情
onMounted(() => {
  fetchOrderDetail();
});

// 组件卸载前清理（改为 OSS URL 后无需 revokeObjectURL）
onBeforeUnmount(() => {
  resetSelectedFile();
});
</script>

<template>
  <div class="detail-page-layout contract-detail-page">
    <div class="detail-page-body">
      <TradeAgreementDialog v-model="tradeAgreementVisible" />
      <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，返回逻辑沿用 $router.back()） -->
      <BackBar title="签订合同详情" @click="$router.back()" />

      <!-- 加载状态 -->
      <!-- 内容区域 -->
      <!-- 基本信息 -->
      <div class="card-title">基本信息</div>
      <div class="info-card">
        <div class="info-grid">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">合同编号：</span>
              <span class="info-value">{{ orderDetail?.traderOrderAgreementVo?.agreementNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">合同类型：</span>
              <span class="info-value">{{ getSignTypeText(orderDetail?.traderOrderAgreementVo?.signType) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品标识：</span>
              <span class="info-value">{{ orderDetail?.productNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">合同金额：</span>
              <span class="info-value amount">{{ formatAmount(contractAmount) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">付款方式：</span>
              <span class="info-value">{{ getPaymentMethodText(orderDetail?.traderOrderAgreementVo?.paymentMethod) }}</span>
            </div>
            <div v-if="!isFullPayment" class="info-item">
              <span class="info-label">出账周期：</span>
              <template v-if="isPrepayment && paymentStages.length > 0">
                <el-link type="primary" :underline="false" @click="paymentStagesVisible = true">{{ paymentStages.length }}期</el-link>
              </template>
              <span v-else class="info-value">{{ getBillingCycleText(orderDetail?.traderOrderAgreementVo?.billingCycle) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">有效期：</span>
              <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
              <TimeRangeText class="info-value" :start="contractValidPeriod?.validStartTime ?? ''" :end="contractValidPeriod?.validEndTime ?? ''" placeholder="无" />
            </div>
            <div class="info-item">
              <span class="info-label">签订时间：</span>
              <span class="info-value">{{ formatDate(orderDetail?.createTime) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 签署记录：暂时隐藏（开关 SHOW_SIGN_RECORD = false），恢复时置为 true -->
      <template v-if="SHOW_SIGN_RECORD">
        <div class="card-title">签署记录</div>
        <div class="sign-card">
          <div class="sign-content">
            <div class="sign-row">
              <div class="sign-item-new">
                <span class="sign-label">提供方（卖方）</span>
                <el-tag :type="getSignStatusType('seller')" size="small" class="sign-tag">
                  {{ getSignStatusText('seller') }}
                </el-tag>
                <span class="sign-time-value">{{ orderDetail?.traderOrderAgreementVo?.sellerSignTime || '无' }}</span>
              </div>
            </div>
            <div class="sign-row">
              <div class="sign-item-new">
                <span class="sign-label">使用方（买方）</span>
                <el-tag :type="getSignStatusType('buyer')" size="small" class="sign-tag">
                  {{ getSignStatusText('buyer') }}
                </el-tag>
                <span class="sign-time-value">{{ orderDetail?.traderOrderAgreementVo?.buyerSignTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 数字合约信息 -->
      <div class="card-title">数字合约信息</div>
      <div class="digital-contract-card">
        <div class="info-grid">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">数字合约名称：</span>
              <span class="info-value">{{ orderDetail?.traderOrderContractVo?.contractName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">合约标识：</span>
              <span class="info-value">
                <el-link type="primary" :underline="false" @click="openDigitalContractDetail(orderDetail?.traderOrderContractVo?.contractNo || '')">{{
                  orderDetail?.traderOrderContractVo?.contractNo || '无'
                }}</el-link>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">合约签订时间：</span>
              <span class="info-value">{{ orderDetail?.traderOrderContractVo?.signTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">合约有效期：</span>
              <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
              <TimeRangeText
                class="info-value"
                :start="orderDetail?.traderOrderContractVo?.validStartTime ?? ''"
                :end="orderDetail?.traderOrderContractVo?.validEndTime ?? ''"
                placeholder="无"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- 下半部分：合同签署记录 (PDF) 线上合同 -->
      <div v-if="route.query.contractType === '线上合同'">
        <div class="card-title">合同签署记录</div>
        <div class="contract-body-card">
          <div class="pdf-container">
            <VuePdfEmbed v-if="pdfSource" :source="pdfSource" @loaded="handlePdfLoaded" @error="handlePdfError" />
            <div v-else class="empty-pdf">暂无合同文件</div>
          </div>
        </div>
      </div>

      <!-- 签署方信息 线上合同 -->
      <div v-if="route.query.contractType === '线上合同'">
        <div class="card-title">签署信息</div>
        <div class="signatories-card">
          <!-- 提供方（卖方） -->
          <div class="signatory-card">
            <div class="signatory-header">
              <span class="signatory-role">提供方（卖方）</span>
            </div>
            <div class="signatory-body">
              <div class="signatory-item">
                <span class="signatory-label">公司名称：</span>
                <span class="signatory-value">{{ orderDetail?.sellerCompanyName || '无' }}</span>
                <span class="signatory-status" :class="orderDetail?.traderOrderAgreementVo?.sellerSignTime ? 'status-signed' : 'status-pending'">
                  {{ orderDetail?.traderOrderAgreementVo?.sellerSignTime ? '已签署' : '待签署' }}
                </span>
              </div>
              <div class="signatory-item">
                <span class="signatory-label">电子签章：</span>
                <div class="seal-area">
                  <div v-if="orderDetail?.traderOrderAgreementVo?.sellerSignTime" class="seal-image">
                    <svg viewBox="0 0 100 100" width="50" height="50">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#c41e3a" stroke-width="3" />
                      <text x="50" y="45" text-anchor="middle" font-size="10" fill="#c41e3a" font-weight="bold">电子签章</text>
                      <text x="50" y="60" text-anchor="middle" font-size="8" fill="#c41e3a">{{ orderDetail?.sellerCompanyName || '' }}</text>
                    </svg>
                  </div>
                  <el-button v-else type="primary" size="small" class="sign-btn" @click="openSignature">去签章</el-button>
                </div>
              </div>
              <div class="signatory-item">
                <span class="signatory-label">签署时间：</span>
                <span class="signatory-value">{{ orderDetail?.traderOrderAgreementVo?.sellerSignTime || '无' }}</span>
              </div>
            </div>
          </div>

          <!-- 使用方（买方） -->
          <div class="signatory-card">
            <div class="signatory-header">
              <span class="signatory-role">使用方（买方）</span>
            </div>
            <div class="signatory-body">
              <div class="signatory-item">
                <span class="signatory-label">公司名称：</span>
                <span class="signatory-value">{{ orderDetail?.buyerName || '无' }}</span>
                <span class="signatory-status" :class="orderDetail?.traderOrderAgreementVo?.buyerSignTime ? 'status-signed' : 'status-pending'">
                  {{ orderDetail?.traderOrderAgreementVo?.buyerSignTime ? '已签署' : '待签署' }}
                </span>
              </div>
              <div class="signatory-item">
                <span class="signatory-label">电子签章：</span>
                <div class="seal-area">
                  <div v-if="orderDetail?.traderOrderAgreementVo?.buyerSignTime" class="seal-image">
                    <svg viewBox="0 0 100 100" width="50" height="50">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#c41e3a" stroke-width="3" />
                      <text x="50" y="45" text-anchor="middle" font-size="10" fill="#c41e3a" font-weight="bold">电子签章</text>
                      <text x="50" y="60" text-anchor="middle" font-size="8" fill="#c41e3a">{{ orderDetail?.buyerName || '' }}</text>
                    </svg>
                  </div>
                  <span v-else>-</span>
                </div>
              </div>
              <div class="signatory-item">
                <span class="signatory-label">签署时间：</span>
                <span class="signatory-value">{{ orderDetail?.traderOrderAgreementVo?.buyerSignTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 上传合同附件（线下合同签署记录） -->
      <div v-if="route.query.contractType === '线下合同'">
        <div class="card-title">合同签署记录</div>
        <div class="offline-preview-grid">
          <offlinePartyContractPanel
            role="seller"
            sign-mode
            :company-name="orderDetail?.sellerCompanyName"
            :contact="sellerContact"
            :file-name="sellerFileName"
            :file-url="sellerFileUrl"
            :file-type="sellerFileType"
            :oss-id="sellerOssId"
            :upload-time="orderDetail?.traderOrderAgreementVo?.sellerSignTime"
            hide-upload-time
            :show-upload="
              !orderDetail?.traderOrderAgreementVo?.sellerAgreementUrl ||
              !orderDetail?.traderOrderAgreementVo?.buyerAgreementUrl ||
              !!selectedFileName
            "
            @upload="handleUploadClick"
            @delete="handleDeleteFile"
          />
          <offlinePartyContractPanel
            role="buyer"
            sign-mode
            :company-name="orderDetail?.buyerName"
            :contact="buyerContact"
            :file-name="orderDetail?.traderOrderAgreementVo?.buyerFileName"
            :file-url="orderDetail?.traderOrderAgreementVo?.buyerAgreementUrl"
            :oss-id="orderDetail?.traderOrderAgreementVo?.buyerAgreementOssId"
            :upload-time="orderDetail?.traderOrderAgreementVo?.buyerSignTime"
            hide-upload-time
          />
        </div>
      </div>
    </div>

    <!-- 隐藏的文件上传组件 -->
    <el-upload
      ref="sellerUploadRef"
      action="#"
      :auto-upload="false"
      :show-file-list="false"
      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
      @change="handleFileUpload"
      style="display: none"
    />

    <div class="detail-page-footer">
      <el-button plain type="primary" @click="handleCancel">取消</el-button>
      <!-- 当选择了文件、或买/卖任一方尚未提交时，允许提交（覆盖）-->
      <el-button
        v-if="selectedFileName || !orderDetail?.traderOrderAgreementVo?.sellerAgreementUrl || !orderDetail?.traderOrderAgreementVo?.buyerAgreementUrl"
        type="primary"
        :loading="uploading"
        @click="handleSubmit"
      >
        提交
      </el-button>
    </div>

    <!-- 签名弹窗 -->
    <Signature ref="signatureRef" />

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
</template>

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

.contract-detail-page {
  background-color: #f5f7fa;
}

.card-header-flex {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin-bottom: 16px;
}

.card-title {
  position: relative;
  margin-bottom: 13px;
  padding-left: 10px;
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 16px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

/* 数字合约信息卡片 */
.digital-contract-card {
  padding: 24px 31px;
  background: #ffffff;
  margin-bottom: 13px;
  border-radius: 8px;

  .info-grid {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .info-row {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 0;
  }

  .info-item {
    flex: 0 0 33.33%;
    min-width: 200px;
    display: flex;
    align-items: center;

    .info-label {
      font-size: 14px;
      color: #262626;
      white-space: nowrap;
    }

    .info-value {
      font-size: 14px;
      color: #262626;
    }
  }
}

/* 基本信息卡片 */
.info-card {
  flex: 1;
  padding: 36px 31px;
  background: #fff;
  margin-bottom: 13px;
  border-radius: 8px;

  .info-grid {
    display: flex;
    flex-direction: column;
    gap: 36px;
  }

  .info-row {
    display: flex;
    flex-wrap: wrap;
    gap: 36px 0;
  }

  .info-item {
    flex: 0 0 33.33%;
    min-width: 200px;
    display: flex;
    align-items: center;
    white-space: nowrap;

    .info-label {
      font-size: 14px;
      color: #262626;
      white-space: nowrap;
    }

    .info-value {
      font-size: 14px;
      color: #262626;

      &.amount {
        color: #177ffe;
        font-weight: 600;
      }
    }
  }
}

/* 签署记录卡片 */
.sign-card {
  width: 100%;
  margin-bottom: 13px;
  background: #fff;
  border-radius: 8px;
  padding: 24px 31px;

  .sign-content {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .sign-row {
    display: flex;
  }

  .sign-item-new {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
  }

  .sign-label {
    font-size: 14px;
    color: #262626;
    min-width: 100px;
  }

  .sign-tag {
    font-size: 12px;
  }

  .sign-time-value {
    font-size: 14px;
    color: #262626;
  }
}

/* 合同正文卡片 (PDF) */
.contract-body-card {
  background: #fff;
  padding: 36px 31px;
  border-radius: 8px;
  height: 600px;
  margin-bottom: 13px;
}

.pdf-container {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: flex-start; // 修改为 flex-start，避免垂直居中导致的溢出感
  background-color: #fff;
  overflow: auto; // 添加滚动条，防止内容超出容器

  // 强制 vue-pdf-embed 的根元素适应内容
  :deep(.vue-pdf-embed) {
    display: block; // 改为 block，更稳定
    width: 100%;
    height: auto; // 高度自适应
  }

  /* 让 PDF 组件自适应容器宽度 */
  :deep(canvas) {
    width: 100% !important; // 宽度占满容器
    height: auto !important; // 高度随宽度比例自动调整，防止变形
    display: block;
  }
}

.empty-pdf {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 400px;
  color: #909399;
}

/* 签署方信息卡片 - 使用双栏网格布局 */
.offline-preview-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 24px;

  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
  }
}

/* 签署方信息卡片 */
.signatories-card {
  display: flex;
  gap: 20px;
  margin-bottom: 24px;
}

.signatory-card {
  flex: 0 0 25%;
  background: #fff;
  border-radius: 8px;
}

.signatory-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  background-color: #e6f1ff;
  border-radius: 8px;
}

.signatory-role {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.signatory-status {
  font-size: 13px;
  padding: 2px 12px;
  border-radius: 12px;

  &.status-signed {
    background-color: #e8f5e9;
    color: #4caf50;
  }

  &.status-pending {
    background-color: #fdf6ec;
    color: #e6a23c;
  }
}

.signatory-body {
  .signatory-item {
    display: flex;
    align-items: center;
    padding: 16px;
  }

  .signatory-label {
    width: 70px;
    flex-shrink: 0;
    font-size: 14px;
    color: #404040;
  }

  .signatory-value {
    flex: 1;
    font-size: 14px;
    color: #404040;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.seal-area {
  flex: 1;
  display: flex;
  align-items: center;
  min-height: 50px;
}

.seal-image {
  display: flex;
  align-items: center;
}

.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  .el-icon {
    color: #177fff;
    font-size: 16px;
  }
}

.sign-btn {
  :deep(.el-button) {
    padding: 4px 16px;
    font-size: 13px;
  }
}
</style>
