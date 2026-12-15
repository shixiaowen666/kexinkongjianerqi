/**
 * Info
 * 功能：审核时间轴相关类型
 * 版本：v1.1.0
 * 创建人：黄斌斌
 * 修改记录：
 * 2026-08-05 从 DataTradePlatform 抽离至公共组件包
 * 2026-09-16 新增 termination（已终止）UI 状态
 */

/** 审批进度节点 */
export interface ApprovalProgressNode {
  nodeName?: string;
  nodeCode?: string;
  /** 节点状态：pass / waiting / back / cancel / termination / done 等 */
  status?: string;
  statusText?: string;
  finishTime?: string;
  approver?: string;
  approverText?: string;
  message?: string | null;
  customNode?: boolean;
}

/** 时间轴 UI 状态 */
export type AuditUiStatus = 'initiate' | 'pass' | 'reject' | 'pending' | 'termination';
