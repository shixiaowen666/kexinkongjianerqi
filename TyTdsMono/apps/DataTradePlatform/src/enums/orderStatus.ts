/**
 * 标题：         orderStatus.ts
 * 功能：         订单状态枚举
 * 说明：         正数状态(0-9)为正常流程，负数状态(-1、-2、-3)为异常流程
 * 当前版本：     1.0
 * 创建信息：     Created by 李杰 on 2026-07-22
 * 修改记录：
 * 修改人：        李杰
 *   -  2026-07-22：创建订单状态枚举，替代魔法数字
 */

/**
 * 订单状态枚举
 */
export enum OrderStatus {
  /** 提供方待审核 */
  PendingReview = 0,
  /** 签署合约中 */
  SigningContract = 1,
  /** 合同签署中 */
  ContractSigning = 2,
  /** 合同审核中 */
  ContractAudit = 3,
  /** 待上传凭证 */
  WaitingVoucher = 4,
  /** 卖方确认凭证中 */
  ConfirmingPayment = 5,
  /** 财务审核凭证中 */
  FinanceAudit = 6,
  /** 管理员审核凭证中 */
  AdminAudit = 7,
  /** 待开通 */
  WaitingOpen = 8,
  /** 已开通 */
  Opened = 9,
  /** 订单驳回 */
  Rejected = -1,
  /** 订单终止 */
  Terminated = -2,
  /** 凭证驳回 */
  VoucherRejected = -3
}

/**
 * 用于状态文本显示和样式生成
 */
export const OrderStatusConfig = {
  [OrderStatus.PendingReview]: { label: '提供方待审核', color: '#e6a23c' },
  [OrderStatus.SigningContract]: { label: '签署合约中', color: '#409eff' },
  [OrderStatus.ContractSigning]: { label: '合同签署中', color: '#409eff' },
  [OrderStatus.ContractAudit]: { label: '合同审核中', color: '#909399' },
  [OrderStatus.WaitingVoucher]: { label: '待上传凭证', color: '#67c23a' },
  [OrderStatus.ConfirmingPayment]: { label: '卖方确认凭证中', color: '#67c23a' },
  [OrderStatus.FinanceAudit]: { label: '财务审核凭证中', color: '#e6a23c' },
  [OrderStatus.AdminAudit]: { label: '管理员审核凭证中', color: '#909399' },
  [OrderStatus.WaitingOpen]: { label: '待开通', color: '#c0c4cc' },
  [OrderStatus.Opened]: { label: '已开通', color: '#00b42a' },
  [OrderStatus.Rejected]: { label: '订单驳回', color: '#D83437' },
  [OrderStatus.Terminated]: { label: '订单终止', color: '#888888' },
  [OrderStatus.VoucherRejected]: { label: '凭证驳回', color: '#D83437' }
} as const;

/**
 * 获取订单状态文本
 * @param status 订单状态码
 * @returns 状态文本
 */
export function getOrderStatusLabel(status: number): string {
  return OrderStatusConfig[status as OrderStatus]?.label || String(status);
}

/**
 * 获取订单状态颜色
 * @param status 订单状态码
 * @returns 颜色值
 */
export function getOrderStatusColor(status: number): string {
  return OrderStatusConfig[status as OrderStatus]?.color || '#909399';
}
