<!--
  标题：         uploadPaymentDialog.vue
  功能：         上传支付凭证弹框
  说明：         买方上传服务费和订单支付凭证，支持重新上传并显示驳回原因
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-07-18
  修改记录：
  修改人：       李杰
    -  2026-07-18：重构上传逻辑，对接真实文件上传API
    -  2026-07-18：添加文件选择、上传进度、文件预览功能
    -  2026-07-18：支持重新上传模式，显示驳回原因
-->
<template>
  <el-dialog v-model="visible" :title="dialogTitle" width="720px" :before-close="handleClose" destroy-on-close>
    <!-- 订单基础信息区域 -->
    <div class="order-info-card">
      <div class="info-row">
        <span class="label">订单编号</span>
        <span class="value">{{ orderData.orderNo }}</span>
      </div>
      <div class="info-row">
        <span class="label">产品名称</span>
        <span class="value">{{ orderData.productName }}</span>
      </div>
      <div class="info-row">
        <span class="label">使用方/需求方</span>
        <span class="value">{{ orderData.buyerName }}</span>
      </div>
      <div class="info-row">
        <span class="label">订单金额</span>
        <span class="value money-text">¥ {{ formatAmount(orderData.totalAmount) }}</span>
      </div>
      <!-- 驳回原因（重新上传时显示） -->
      <div v-if="isReupload && rejectReason" class="info-row reject-row">
        <span class="label">驳回原因</span>
        <span class="value reject-text">{{ rejectReason }}</span>
      </div>
    </div>

    <!-- 上传凭证区域 -->
    <div class="upload-wrap">
      <div class="upload-title">上传凭证</div>

      <!-- 文件上传组件 -->
      <el-upload
        ref="uploadRef"
        class="upload-area"
        drag
        :auto-upload="false"
        :limit="1"
        :on-change="handleFileChange"
        :on-exceed="handleExceed"
        :before-remove="handleBeforeRemove"
        accept=".pdf,.jpg,.jpeg,.png"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">支持格式：PDF、JPG、PNG，文件大小不超过10MB</div>
        </template>
      </el-upload>

      <!-- 已选择文件展示 -->
      <div v-if="selectedFile" class="file-card">
        <div class="file-icon">
          <el-icon :size="40" color="#409eff"><Document /></el-icon>
        </div>
        <div class="file-info">
          <div class="file-name">{{ selectedFile.name }}</div>
          <div class="file-size">{{ formatFileSize(selectedFile.size) }}</div>
        </div>
        <el-button type="danger" :icon="Delete" circle size="small" @click="handleRemoveFile" />
      </div>
    </div>

    <!-- 备注输入区域 -->
    <div class="remark-wrap">
      <div class="remark-title">备注</div>
      <el-input
        v-model="form.remark"
        type="textarea"
        rows="4"
        placeholder="(选填 例如:对公转账，银行流水号:XXXX;或发票已开，请查收等)"
        maxlength="200"
        show-word-limit
      />
      <div class="remark-tip">可填写银行流水号、转账备注、发票信息等，方便提供方（卖方）核对</div>
    </div>

    <!-- 底部操作按钮 -->
    <template #footer>
      <div class="footer-btns">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="handleSubmit"> 确认上传 </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { UploadFilled, Document, Delete } from '@element-plus/icons-vue';
import type { UploadFile, UploadInstance } from 'element-plus';
import { uploadPaymentVoucher, FileType } from '@/api/userCenter/orderManage';
import type { TraderOrderVo } from '@/api/userCenter/orderManage/types';

interface Props {
  modelValue: boolean;
  orderData: TraderOrderVo;
  /** 用户角色：buyer 买方 | seller 卖方 */
  userRole?: 'buyer' | 'seller';
  /** 是否为重新上传（被驳回后重新上传） */
  isReupload?: boolean;
  /** 驳回原因 */
  rejectReason?: string;
}

const props = withDefaults(defineProps<Props>(), {
  userRole: 'buyer',
  isReupload: false,
  rejectReason: ''
});
const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'success': [];
}>();

const visible = ref(false);
const uploading = ref(false);
const uploadRef = ref<UploadInstance>();
const selectedFile = ref<File | null>(null);

const form = reactive({
  remark: ''
});

// 动态标题
const dialogTitle = computed(() => {
  return props.isReupload ? '重新上传支付凭证' : '上传支付凭证';
});

// 格式化金额
const formatAmount = (amount?: number) => {
  if (amount === undefined || amount === null) return '0';
  return amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// 格式化文件大小
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

// 监听弹窗开关
watch(
  () => props.modelValue,
  (val) => {
    visible.value = val;
    if (val) {
      // 重置表单
      form.remark = '';
      selectedFile.value = null;
      uploadRef.value?.clearFiles();
    }
  },
  { immediate: true }
);

// 文件选择变化
const handleFileChange = (uploadFile: UploadFile) => {
  if (!uploadFile.raw) return;

  // 验证文件大小（10MB）
  const maxSize = 10 * 1024 * 1024;
  if (uploadFile.raw.size > maxSize) {
    ElMessage.error('文件大小不能超过10MB');
    uploadRef.value?.clearFiles();
    return;
  }

  // 验证文件格式
  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
  if (!allowedTypes.includes(uploadFile.raw.type)) {
    ElMessage.error('只支持PDF、JPG、PNG格式的文件');
    uploadRef.value?.clearFiles();
    return;
  }

  selectedFile.value = uploadFile.raw;
};

// 文件数量超出
const handleExceed = () => {
  ElMessage.warning('只能上传1个文件，请先删除已选择的文件');
};

// 删除文件前确认
const handleBeforeRemove = () => {
  return true;
};

// 手动删除文件
const handleRemoveFile = () => {
  selectedFile.value = null;
  uploadRef.value?.clearFiles();
};

// 关闭弹窗
const handleClose = () => {
  if (uploading.value) {
    ElMessage.warning('文件上传中，请稍候...');
    return;
  }
  emit('update:modelValue', false);
};

// 提交上传
const handleSubmit = async () => {
  // 校验文件
  if (!selectedFile.value) {
    ElMessage.warning('请先选择要上传的凭证文件');
    return;
  }

  // 根据用户角色确定文件类型
  const fileType = props.userRole === 'seller' ? FileType.SERVICE_FEE_SELLER : FileType.PAYMENT_BUYER;

  uploading.value = true;
  try {
    const uploadParams = {
      serviceFeeFile: props.userRole === 'seller' ? selectedFile.value : undefined,
      paymentFile: props.userRole === 'buyer' ? selectedFile.value : undefined,
      orderId: String(props.orderData.orderId),
      orderNo: props.orderData.orderNo || '',
      partyRole: props.userRole,
      fileType: fileType
    };

    // 调用上传接口
    await uploadPaymentVoucher(uploadParams);

    ElMessage.success('上传成功');
    emit('success');
    emit('update:modelValue', false);
  } catch (error) {
    ElMessage.error('上传失败，请重试');
  } finally {
    uploading.value = false;
  }
};
</script>

<style scoped lang="scss">
// 驳回原因提示（简洁样式）
.reject-reason-alert {
  margin-top: 16px;
  margin-bottom: 24px;
  font-size: 14px;
  color: #f56c6c;
  line-height: 1.6;
}

// 订单信息卡片
.order-info-card {
  background-color: #f8faff;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 24px;
  .info-row {
    display: flex;
    margin-bottom: 12px;
    align-items: center;
    &:last-child {
      margin-bottom: 0;
    }
    .label {
      width: 110px;
      flex-shrink: 0;
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: normal;
      font-size: 14px;
      color: #333333;
      line-height: 22px;
      text-align: left;
    }
    .value {
      flex: 1;
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: normal;
      font-size: 14px;
      color: #262626;
      line-height: 22px;
      text-align: left;
    }
    .money-text {
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: normal;
      font-size: 14px;
      color: #262626;
      line-height: 22px;
      text-align: left;
    }
    .reject-text {
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: normal;
      font-size: 14px;
      color: #c60e3b;
      line-height: 22px;
    }
  }
  .reject-row {
    margin-top: 12px;

    .label {
      color: #c60e3b;
    }
  }
}

// 上传区域
.upload-wrap {
  margin-bottom: 24px;
  .upload-title {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #333333;
    line-height: 22px;
    text-align: left;
    margin-bottom: 12px;
  }

  .upload-area {
    :deep(.el-upload-dragger) {
      padding: 40px;
      border: 1px dashed #d9d9d9;
      border-radius: 6px;
      background-color: #fafafa;
      transition: all 0.3s;

      &:hover {
        border-color: #409eff;
      }
    }

    :deep(.el-icon--upload) {
      font-size: 67px;
      color: #c0c4cc;
      margin-bottom: 16px;
    }

    :deep(.el-upload__text) {
      color: #606266;
      font-size: 14px;

      em {
        color: #409eff;
        font-style: normal;
      }
    }

    :deep(.el-upload__tip) {
      margin-top: 7px;
      font-size: 12px;
      color: #909399;
    }
  }

  .file-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    margin-top: 16px;
    background-color: #f8faff;
    border-radius: 6px;
    border: 1px solid #e4e7ed;

    .file-icon {
      flex-shrink: 0;
    }

    .file-info {
      flex: 1;
      min-width: 0;

      .file-name {
        font-size: 14px;
        color: #303133;
        margin-bottom: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .file-size {
        font-size: 12px;
        color: #909399;
      }
    }
  }
}

// 备注区域
.remark-wrap {
  margin-bottom: 24px;
  .remark-title {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #333333;
    line-height: 22px;
    text-align: left;
    margin-bottom: 12px;
  }
  .remark-tip {
    font-size: 12px;
    color: #909399;
    margin-top: 6px;
  }
}

// 底部按钮
.footer-btns {
  display: flex;
  justify-content: center;
  gap: 16px;
}
</style>
