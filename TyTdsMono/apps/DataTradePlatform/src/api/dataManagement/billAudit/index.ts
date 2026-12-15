/**
 * 标题：         billAudit/index.ts
 * 功能：         账单支付凭证审批相关接口
 * 说明：         前缀 /data-trade，对齐 Apifox「账单支付凭证审批」
 * 当前版本：     1.2
 * 创建信息：     Created by 姚磊 on 2026-08-05
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { BillAuditDetailVo, BillAuditHandleForm, BillAuditListQuery, BillAuditListVo, BillVoucherBatchAuditHandleBo } from './types';

const baseUrl = '/data-trade';

/**
 * @date 2026-08-05
 * @author 姚磊
 * 审批单列表
 * GET /data-trade/billAudit/list
 */
export const listBillAudit = (
  query?: BillAuditListQuery
): AxiosPromise<{
  rows?: BillAuditListVo[];
  total?: number;
}> => {
  return request({
    url: `${baseUrl}/billAudit/list`,
    method: 'get',
    params: query
  });
};

/**
 * @date 2026-08-05
 * @author 姚磊
 * 审批聚合详情（管理员审核详情页）
 * GET /data-trade/billAudit/detail/{id}
 */
export const getBillAuditDetail = (
  id: number | string
): AxiosPromise<{
  data?: BillAuditDetailVo;
}> => {
  return request({
    url: `${baseUrl}/billAudit/detail/${id}`,
    method: 'get'
  });
};

/**
 * @date 2026-08-06
 * @author 姚磊
 * 账单凭证审批通过
 * POST /data-trade/billAudit/approve
 * body: auditId、taskId、message（可选）
 */
export const approveBillAudit = (data: BillAuditHandleForm) => {
  return request({
    url: `${baseUrl}/billAudit/approve`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-08-06
 * @author 姚磊
 * 账单凭证审批驳回
 * POST /data-trade/billAudit/reject
 * body: auditId、taskId、message（驳回原因必填）
 */
export const rejectBillAudit = (data: BillAuditHandleForm) => {
  return request({
    url: `${baseUrl}/billAudit/reject`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-10-27
 * 账单审批批量办理
 * POST /data-trade/billAudit/batch-audit
 */
export const batchAuditBillVoucher = (data: BillVoucherBatchAuditHandleBo) => {
  return request({
    url: `${baseUrl}/billAudit/batch-audit`,
    method: 'post',
    data
  });
};
