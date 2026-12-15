/*
 * 标题：      orderAudit/type.ts
 * 功能：      订单审核 API 类型定义
 * 说明：      定义订单独立审批批量办理相关入参类型
 * 当前版本：   1.0
 */

/**
 * 订单独立审批批量办理参数（对应后端 OrderIndependentBatchAuditHandleBo）
 * POST /data-trade/orderAudit/contract/batch-audit
 */
export interface OrderIndependentBatchAuditHandleBo {
  /** 审核单ID列表（对应 auditBills[].id） */
  auditIds: (number | string)[];
  /** 是否同意；true 为通过，false 为驳回 */
  approved: boolean;
  /** 审批意见；驳回时必填 */
  message?: string;
}
