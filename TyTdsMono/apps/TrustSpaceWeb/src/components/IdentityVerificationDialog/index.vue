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
          <span>证件号：{{ maskedCertNo }}</span>
        </div>
        <el-button type="primary" class="approve-button" @click="handleApprove">去审核</el-button>
      </template>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import approvalingImg from '@/assets/images/approvaling.png';
import approvalSuccessImg from '@/assets/images/approvalSucces.png';
import approvalFailImg from '@/assets/images/approvalFail.png';
// ✅ 已回退：恢复使用后端身份核验接口(commit 06e3e1dc 版本)
import { postUserAuthVerify } from '@/api/identity/userauth';
import type { UserAuthHandleForm, UserAuthDetailVo } from '@/api/identity/userauth/types';
// ❌ 新版(阿里云二要素/四要素)实现已注释停用,保留备查: commit bad786db
// import { postUserVerify, postCompanyVerify } from '@/api/identity/userauth';

type VerificationStatus = 'checking' | 'success' | 'fail';
type VerificationResult = 'success' | 'fail';

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    userName?: string;
    certNo?: string;
    applyId?: string | number; // ✅ 申请ID
    subjectCategory?: string; // ✅ 主体类别
    taskId?: string | number; // ✅ 任务ID（可选）
    /** 新版(已回退)详情数据：当前版本不使用,仅保留声明以兼容调用方传参 */
    detail?: UserAuthDetailVo | null;
  }>(),
  {
    modelValue: false,
    userName: '',
    certNo: '',
    applyId: '',
    subjectCategory: '',
    taskId: undefined,
    detail: undefined
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'approve', value: VerificationResult): void;
  (e: 'close', result: VerificationResult): void;
}>();

let timer: ReturnType<typeof setTimeout> | null = null;
const status = ref<VerificationStatus>('checking');

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const userName = computed(() => props.userName);
const certNo = computed(() => props.certNo);

const maskCertNo = (value?: string) => {
  if (!value) return '-';
  const cert = String(value);
  if (cert.length <= 4) return '*'.repeat(cert.length);
  if (cert.length <= 7) return `${cert.slice(0, 1)}${'*'.repeat(cert.length - 2)}${cert.slice(-1)}`;
  return `${cert.slice(0, 3)}${'*'.repeat(cert.length - 7)}${cert.slice(-4)}`;
};

const maskedCertNo = computed(() => maskCertNo(certNo.value));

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

    // ✅ 直接使用后端返回结果，无映射（接口返回 boolean）
    status.value = result.data === true ? 'success' : 'fail';

    timer = null;
  } catch (error) {
    console.error('身份核验失败:', error);
    status.value = 'fail';
    timer = null;
  }
};

/*
 * ❌ 新版实现（已回退停用，保留备查，来源 commit bad786db：接入阿里云个人二要素/企业四要素核验）
 * 恢复方式：将下方代码替换 startVerification 的 try 块，并把 import 切回
 * `import { postUserVerify, postCompanyVerify } from '@/api/identity/userauth';`
 *
 *   const detail = props.detail;
 *   if (!detail) {
 *     console.error('身份核验失败：缺少详情数据');
 *     status.value = 'fail';
 *     timer = null;
 *     return;
 *   }
 *
 *   await new Promise((resolve) => {
 *     timer = setTimeout(resolve, 5000);
 *   });
 *
 *   const isPerson = detail.subjectCategory === '0';
 *   if (isPerson) {
 *     const personApply = detail.personApply;
 *     if (!personApply?.realName || !personApply?.certNo) {
 *       console.error('身份核验失败：个人详情缺少真实姓名或证件号');
 *       status.value = 'fail';
 *       timer = null;
 *       return;
 *     }
 *     const result = await postUserVerify({ name: personApply.realName, idCard: personApply.certNo });
 *     status.value = result?.data?.consistent === true ? 'success' : 'fail';
 *   } else {
 *     const companyApply = detail.companyApply ?? detail.companyApplyVo;
 *     if (!companyApply?.orgName || !companyApply?.creditCode || !companyApply?.legalRepName || !companyApply?.legalRepCertNo) {
 *       console.error('身份核验失败：企业详情缺少必填四要素');
 *       status.value = 'fail';
 *       timer = null;
 *       return;
 *     }
 *     const result = await postCompanyVerify({
 *       orgName: companyApply.orgName,
 *       creditCode: companyApply.creditCode,
 *       legalRepName: companyApply.legalRepName,
 *       legalRepCertNo: companyApply.legalRepCertNo,
 *       userAuthorization: true
 *     });
 *     status.value = result?.data?.verified === true ? 'success' : 'fail';
 *   }
 *
 *   timer = null;
 */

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
  emit('close', status.value as VerificationResult);
  status.value = 'checking';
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
