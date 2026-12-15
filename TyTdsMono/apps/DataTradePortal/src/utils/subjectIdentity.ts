/**
 * 标题：      subjectIdentity.ts
 * 功能：      门户主体认证状态同步与判断
 * 说明：      登录后调 GET /user/status；enrollType 为 1/2/3 时需跳转平台认证
 * 开发信息：   Created by 郭旭东 2026-09-04
 */
import { getUserVerificationStatus } from '@/api/accountVerification';
import { isVerificationEnrollType } from '@/api/accountVerification/types';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';

/** 同步服务端用户认证状态（GET /user/status） */
export const syncSubjectIdentityStatus = async (): Promise<void> => {
  const subjectStore = useSubjectIdentityStore();
  try {
    const { data } = await getUserVerificationStatus();
    subjectStore.applyUserStatus(data);
  } catch {
    // 仅以 /user/status 为准；失败时不抛错，按未加载处理
  }
};

/**
 * 当前用户是否属于「认证账号」（未完成认证）
 * enrollType 1 审核中 / 2 未认证 / 3 驳回 → true
 */
export const needsAccountVerification = (): boolean => {
  const subjectStore = useSubjectIdentityStore();
  if (!subjectStore.statusLoaded) {
    return false;
  }
  return isVerificationEnrollType(subjectStore.enrollType);
};
