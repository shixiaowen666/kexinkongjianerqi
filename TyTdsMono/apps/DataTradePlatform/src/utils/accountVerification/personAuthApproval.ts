/**
 * 标题：      personAuthApproval.ts
 * 功能：      认证审批状态解析（个人/企业共用）
 * 说明：      将 GET .../user/authProgress（mine）中的状态归一为页面展示态
 * 使用页面：  approvalStatus
 * 开发信息：   Created by 郭旭东 2026-07-06；2026-08-07 移除未使用的进度映射导出
 */
import type { PersonAuthApplyMineVO, VerificationApprovalStatus } from '@/api/accountVerification/types';

/** 判定为「驳回」的 authStatus / flowStatus 取值（小写） */
const REJECTED_STATUS = new Set(['rejected', 'reject', 'refuse', 'refused', 'back']);
/** 判定为「通过」的取值 */
const APPROVED_STATUS = new Set(['approved', 'pass', 'passed', 'finish', 'finished', 'done']);
/** 判定为「审批中」的取值 */
const PENDING_STATUS = new Set(['pending', 'waiting', 'processing']);

/**
 * 解析整体审批状态（顶部状态区用）
 * 优先：任一进度节点 status === 'back' → rejected
 * 其次：personApply.authStatus 或 progress.flowStatus 归一化
 * @returns 'pending' | 'approved' | 'rejected'
 */
export const resolvePersonAuthApprovalStatus = (data?: PersonAuthApplyMineVO | null): VerificationApprovalStatus => {
  const hasRejectedNode = data?.progress?.nodes?.some((node) => node.status === 'back');
  if (hasRejectedNode) {
    return 'rejected';
  }

  const authStatus = String(data?.personApply?.authStatus || data?.progress?.flowStatus || '').toLowerCase();
  if (!authStatus) {
    return 'pending';
  }
  if (REJECTED_STATUS.has(authStatus)) {
    return 'rejected';
  }
  if (APPROVED_STATUS.has(authStatus)) {
    return 'approved';
  }
  if (PENDING_STATUS.has(authStatus)) {
    return 'pending';
  }
  return 'pending';
};
