/**
 * 标题：      connector/auth/types.ts
 * 功能：      连接器认证管理 - 类型定义
 * 说明：      连接器认证走工作流任务办理，批量审批对应 POST /workflow/task/batchAudit
 *            任务 ID 来自列表行 currentTaskId（详情页 completeTask 亦使用该字段）
 * 当前版本：   1.0
 * 创建人：     沈鑫
 * 创建信息：   Created on 2026-10-27
 * 修改记录：
 * 修改人：     沈鑫
 *   -  2026-10-27：创建：连接器认证批量审批入参 BatchTaskAuditBo；确认 taskIds 取列表行 currentTaskId
 */

/** 工作流任务批量审批入参（BatchTaskAuditBo） */
export interface BatchTaskAuditBo {
  /** 待办理任务 ID，取列表行 currentTaskId */
  taskIds: (string | number)[];
  /** 是否同意：true 通过 / false 驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}
