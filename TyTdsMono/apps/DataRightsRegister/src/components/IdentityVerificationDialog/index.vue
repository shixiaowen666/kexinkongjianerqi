<!--
  标题：      IdentityVerificationDialog.vue
  功能：      身份校验弹窗
  说明：      身份校验
  当前版本：  1.0
  开发信息：  Created by 白地海 2026-06-10
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    title="身份校验"
    width="720px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="identity-verification-dialog"
    @open="handleOpen"
    @close="handleClose"
  >
    <div class="verification-content">
      <template v-if="status === 'checking'">
        <div class="checking-icon">
          <span class="checking-line line-long"></span>
          <span class="checking-line line-short"></span>
          <span class="checking-line line-medium"></span>
          <el-icon class="checking-search"><Search /></el-icon>
        </div>
        <div class="main-text">正在进行身份校验，请耐心等待</div>
        <div class="sub-text">校验通过后，可以继续审批</div>
      </template>

      <template v-else>
        <el-icon class="result-icon" :class="status === 'success' ? 'success-icon' : 'fail-icon'">
          <Check v-if="status === 'success'" />
          <CloseBold v-else />
        </el-icon>
        <div class="result-title">{{ status === 'success' ? '校验通过' : '校验失败' }}</div>
        <div class="identity-info">
          <span>姓名：张三</span>
          <span>证件号：143232xxxxxxxx0987</span>
        </div>
        <el-button type="primary" class="approve-button" @click="handleApprove">去审批</el-button>
      </template>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { Check, CloseBold, Search } from '@element-plus/icons-vue';

type VerificationStatus = 'checking' | 'success' | 'fail';
type VerificationResult = 'success' | 'fail';

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
  }>(),
  {
    modelValue: false
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'approve', value: VerificationResult): void;
  (e: 'close'): void;
}>();

let timer: ReturnType<typeof setTimeout> | null = null;
const status = ref<VerificationStatus>('checking');

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const clearTimer = () => {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
};

const startVerification = () => {
  clearTimer();
  status.value = 'checking';
  timer = setTimeout(() => {
    status.value = Math.random() > 0.5 ? 'success' : 'fail';
    timer = null;
  }, 5000);
};

const open = () => {
  dialogVisible.value = true;
};

const close = () => {
  dialogVisible.value = false;
};

const handleOpen = () => {
  startVerification();
};

const handleClose = () => {
  clearTimer();
  status.value = 'checking';
  emit('close');
};

const handleApprove = () => {
  emit('approve', status.value as VerificationResult);
};

onBeforeUnmount(() => {
  clearTimer();
});

defineExpose({
  open,
  close
});
</script>

<style lang="scss" scoped>
:deep(.identity-verification-dialog) {
  border-radius: 0;

  .el-dialog__header {
    position: relative;
    height: 32px;
    padding: 0;
    margin-right: 0;
    line-height: 32px;
  }

  .el-dialog__title {
    display: block;
    color: #101010;
    font-size: 12px;
    font-weight: 600;
    line-height: 32px;
    text-align: center;
  }

  .el-dialog__headerbtn {
    top: 4px;
    right: 0;
    width: 24px;
    height: 24px;

    .el-dialog__close {
      color: #101010;
      font-size: 18px;
      font-weight: 600;
    }
  }

  .el-dialog__body {
    height: 230px;
    padding: 0;
  }
}

.verification-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  color: #101010;
  padding-bottom: 40px;
}

.checking-icon {
  position: relative;
  width: 64px;
  height: 56px;
  margin-top: 18px;
  color: #707070;
}

.checking-line {
  position: absolute;
  left: 4px;
  height: 4px;
  background-color: currentcolor;
  border-radius: 4px;
}

.line-long {
  top: 5px;
  width: 48px;
}

.line-short {
  top: 23px;
  width: 16px;
}

.line-medium {
  top: 40px;
  width: 22px;
}

.checking-search {
  position: absolute;
  top: 14px;
  right: 2px;
  font-size: 36px;
}

.main-text {
  margin-top: 28px;
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
}

.sub-text {
  margin-top: 7px;
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
}

.result-icon {
  width: 44px;
  height: 44px;
  margin-top: 22px;
  color: #ffffff;
  font-size: 32px;
  border-radius: 50%;
}

.success-icon {
  background-color: #78b833;
}

.fail-icon {
  background-color: #d63a2f;
}

.result-title {
  margin-top: 24px;
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
}

.identity-info {
  display: flex;
  justify-content: center;
  gap: 48px;
  width: 100%;
  margin-top: 24px;
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
}

.approve-button {
  width: 50px;
  height: 20px;
  min-height: 20px;
  padding: 0;
  margin-top: 20px;
  font-size: 10px;
  border-radius: 2px;
}
</style>
