/**
 * 标题：      subjectIdentity.ts
 * 功能：      门户主体认证状态（极简）
 * 说明：      仅缓存 enrollType，驱动登录后跳转平台认证；不承载认证向导
 * 开发信息：   Created by 郭旭东 2026-09-04
 */
import type { UserVerificationStatusVO } from '@/api/accountVerification/types';
import { ENROLL_TYPE, normalizeEnrollType, type EnrollType } from '@/api/accountVerification/types';
import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useSubjectIdentityStore = defineStore('subjectIdentity', () => {
  /** 服务端认证状态是否已同步 */
  const statusLoaded = ref(false);
  /**
   * 用户认证状态 enrollType（来自 GET /user/status）
   * 0 审批通过 | 1 审核中 | 2 未认证 | 3 驳回
   */
  const enrollType = ref<EnrollType>(ENROLL_TYPE.APPROVED);

  /** 写入 GET /user/status 响应 */
  const applyUserStatus = (status: UserVerificationStatusVO) => {
    statusLoaded.value = true;
    enrollType.value = normalizeEnrollType(status.enrollType);
  };

  /** 退出登录时清空状态 */
  const reset = () => {
    statusLoaded.value = false;
    enrollType.value = ENROLL_TYPE.APPROVED;
  };

  return {
    statusLoaded,
    enrollType,
    applyUserStatus,
    reset
  };
});
