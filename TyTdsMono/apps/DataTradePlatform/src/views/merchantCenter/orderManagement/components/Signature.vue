<!--
  标题：         Signature.vue
  功能：         签名确认弹窗
  说明：         用户确认签名操作的弹窗组件
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-11
  修改记录：
  修改人：       李杰
    -  2026-06-11：创建签名确认弹窗组件
-->
<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'confirm', data: { confirmed: boolean }): void;
}>();

const isChecked = ref(false);
const isLoading = ref(false);
const visible = ref(false);

// 关闭签名弹窗
const handleClose = () => {
  visible.value = false;
};

// 签名弹窗打开
const open = () => {
  visible.value = true;
};

// 确认签署
const handleConfirm = async () => {
  if (!isChecked.value) {
    ElMessage.error('请先确认合同内容无误');
    return;
  }

  isLoading.value = true;
  try {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    ElMessage.success('电子签章成功');
    emit('confirm', { confirmed: true });
    handleClose();
  } catch {
    ElMessage.error('签章失败，请重试');
  } finally {
    isLoading.value = false;
  }
};

defineExpose({
  reset: () => {
    isChecked.value = false;
  },
  open
});
</script>

<template>
  <el-dialog
    v-model="visible"
    title="确认签署"
    width="480px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    class="signature-dialog"
    @close="handleClose"
  >
    <div class="signature-content">
      <p class="contract-info">您即将对《数据产品交易合同》进行电子签署。</p>

      <div class="agreement-list">
        <div class="agreement-item">
          <svg class="check-icon" viewBox="0 0 24 24" width="16" height="16" fill="#409eff">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
          </svg>
          <span>签署即代表您已仔细阅读并同意合同全部条款。</span>
        </div>

        <div class="agreement-item">
          <svg class="check-icon" viewBox="0 0 24 24" width="16" height="16" fill="#409eff">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
          </svg>
          <span>电子签章与纸质签章具有同等法律效力。</span>
        </div>
      </div>

      <div class="confirm-checkbox">
        <el-checkbox v-model="isChecked">我已确认合同内容无误，同意签署电子签章。</el-checkbox>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose" class="btn-cancel">取消</el-button>
        <el-button type="primary" @click="handleConfirm" :loading="isLoading">确认签章</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.signature-dialog {
  :deep(.el-dialog__header) {
    padding: 16px 20px;
    border-bottom: 1px solid #e4e7ed;

    .el-dialog__title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }

  :deep(.el-dialog__body) {
    padding: 24px 20px;
  }

  :deep(.el-dialog__footer) {
    padding: 12px 20px;
    border-top: 1px solid #e4e7ed;
  }
}

.signature-content {
  .contract-info {
    font-size: 14px;
    color: #606266;
    margin-bottom: 20px;
    line-height: 1.6;
  }
}

.agreement-list {
  background-color: #f8fafc;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 20px;
}

.agreement-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 0;
  font-size: 13px;
  color: #606266;
  line-height: 1.5;

  .check-icon {
    flex-shrink: 0;
    margin-top: 2px;
  }
}

.confirm-checkbox {
  :deep(.el-checkbox) {
    font-size: 13px;
    color: #606266;

    .el-checkbox__label {
      color: #606266;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;

  :deep(.el-button) {
    width: 100px;
    height: 34px;
    border-radius: 2px;
  }

  .btn-cancel {
    border-color: #d9d9d9;
    color: #606266;

    &:hover {
      background-color: #f5f5f5;
    }
  }

  .btn-confirm {
    &:disabled {
      background-color: #ccc;
      border-color: #ccc;
      cursor: not-allowed;
    }
  }
}
</style>
