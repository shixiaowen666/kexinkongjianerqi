<!--
  标题：      IdentityVerificationDialog.vue
  功能：      身份校验弹窗
  说明：      身份校验
  当前版本：  1.0
  开发信息：  Created by 白地海 2026-06-10
  修改记录：
  修改人：        李杰
  修改时间：      2026-07-14
  修改内容：      支持传入真实用户信息(姓名和证件号)
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    title="身份核验"
    width="680px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="identity-verification-dialog"
    @open="handleOpen"
    @close="handleClose"
  >
    <div class="verification-content">
      <template v-if="status === 'checking'">
        <img class="status-image status-image--checking" :src="approvalingImg" alt="校验中" />
        <div class="main-text">正在进行身份校验，请耐心等待</div>
        <div class="sub-text">验证通过后，可以继续审批</div>
      </template>

      <template v-else>
        <img
          class="status-image status-image--result"
          :src="status === 'success' ? approvalSuccessImg : approvalFailImg"
          :alt="status === 'success' ? '校验通过' : '校验失败'"
        />
        <div class="result-title">{{ status === 'success' ? '校验通过' : '校验失败' }}</div>
        <div class="identity-info">
          <span>姓名：{{ userName || '-' }}</span>
          <span>证件号：{{ certNo || '-' }}</span>
        </div>
        <el-button type="primary" class="approve-button" @click="handleApprove">去审批</el-button>
      </template>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import approvalingImg from '@/assets/images/approvaling.png';
import approvalSuccessImg from '@/assets/images/approvalSucces.png';
import approvalFailImg from '@/assets/images/approvalFail.png';
import { postUserAuthVerify } from '@/api/identity/userauth';
import type { UserAuthHandleForm } from '@/api/identity/userauth/types';
import { ElMessage } from 'element-plus';

type VerificationStatus = 'checking' | 'success' | 'fail';
type VerificationResult = 'success' | 'fail';

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    userName?: string;
    certNo?: string;
    applyId?: string | number; // ✅ 新增：申请ID
    subjectCategory?: string; // ✅ 新增：主体类别
    taskId?: string | number; // ✅ 新增：任务ID（可选）
  }>(),
  {
    modelValue: false,
    userName: '',
    certNo: '',
    applyId: '',
    subjectCategory: '',
    taskId: undefined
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

const userName = computed(() => props.userName);
const certNo = computed(() => props.certNo);

const clearTimer = () => {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
};

const startVerification = async () => {
  clearTimer();
  status.value = 'checking';

  try {
    // ✅ 调用真实的身份核验接口
    const data: UserAuthHandleForm = {
      applyId: props.applyId, // ✅ 直接使用props，无映射
      subjectCategory: props.subjectCategory, // ✅ 直接使用props，无映射
      taskId: props.taskId, // ✅ 直接使用props，无映射
      message: '身份核验'
    };

    // 模拟等待5秒，让用户看到"正在核验"的动画
    await new Promise((resolve) => {
      timer = setTimeout(resolve, 5000);
    });

    // 调用接口
    const result = await postUserAuthVerify(data);

    // ✅ 直接使用后端返回结果，无映射
    if (result === true || result.data === true) {
      status.value = 'success';
    } else {
      status.value = 'fail';
    }

    timer = null;
  } catch (error) {
    console.error('身份核验失败:', error);
    status.value = 'fail';
    timer = null;
  }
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
  width: 680px;
  height: 420px;
  border-radius: 0;
  display: flex;
  flex-direction: column;
  margin: 0;

  .el-dialog__header {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 56px;
    padding: 0;
    margin-right: 0;
    border-bottom: 1px solid #f0f0f0;
    flex-shrink: 0;
  }

  .el-dialog__title {
    color: #000;
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
    text-align: center;
  }

  .el-dialog__headerbtn {
    top: 50%;
    right: 20px;
    width: 24px;
    height: 24px;
    transform: translateY(-50%);

    .el-dialog__close {
      color: #ccc;
      font-size: 18px;
      font-weight: normal;
    }
  }

  .el-dialog__body {
    flex: 1;
    height: calc(420px - 56px);
    padding: 0;
    overflow: hidden;
  }
}

.verification-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  color: #101010;
}

.status-image {
  display: block;
  object-fit: contain;
}

.status-image--checking {
  width: 160px;
  height: 143px;
  margin-top: 32px;
  margin-bottom: 30px;
}

.status-image--result {
  width: 64px;
  height: 64px;
  margin-top: 9px;
}

.main-text {
  color: #000;
  font-size: 16px;
  font-weight: 650;
  line-height: 24px;
}

.sub-text {
  margin-top: 16px;
  margin-bottom: 66px;
  color: #999;
  font-size: 14px;
  font-weight: normal;
  line-height: 20px;
}

.result-title {
  margin-top: 26px;
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
}

.identity-info {
  display: flex;
  justify-content: center;
  gap: 48px;
  width: 100%;
  margin-top: 17px;
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
}

.approve-button {
  width: 76px;
  height: 36px;
  min-height: 20px;
  padding: 0;
  margin: 24px 0;
  font-size: 10px;
  border-radius: 2px;
}
</style>
