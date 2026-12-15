import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type {
  BillBuyerInfoQuery,
  BillBuyerInfoVo,
  BillListQuery,
  BillListVo,
  BillPayInfoVo,
  BillSellerConfirmInfoVo,
  BillSellerPayInfoVo,
  BillSummaryQuery,
  BillSummaryVo,
  BillUsageDetailQuery,
  BillUsageDetailVo,
  BillVoucherAuditHandleForm,
  UploadBuyerBillVoucherForm,
  UploadSellerBillVoucherForm
} from './types';

const baseUrl = '/data-trade';

/** 端身份：使用方 BuyerUser（买方账单）/ 提供方 MerchantUser（卖方账单） */
export type BillClientRole = 'BuyerUser' | 'MerchantUser' | 'caiwu' | 'deptManger';

/** 只有显式指定端身份时才写入 client-role 请求头，否则沿用 request.ts 的自动判定 */
const roleHeaders = (clientRole?: BillClientRole) => (clientRole ? { 'client-role': clientRole } : undefined);

/**
 * @date 2026-07-28
 * @author 姚磊
 * 获取账单列表
 * GET /data-trade/bill/list
 * @param clientRole 端身份：使用方中心传 'BuyerUser'，不传则按当前用户角色自动判定
 */
export const getBillList = (
  query?: BillListQuery,
  clientRole?: BillClientRole
): AxiosPromise<{
  rows?: BillListVo[];
  total?: number;
}> => {
  return request({
    url: `${baseUrl}/bill/list`,
    method: 'get',
    params: query,
    headers: roleHeaders(clientRole)
  });
};

/**
 * @date 2026-07-28
 * @author 姚磊
 * 账期明细汇总（详情页顶部）
 * GET /data-trade/bill/summary
 * @param clientRole 端身份：使用方中心传 'BuyerUser'，不传则按当前用户角色自动判定
 */
export const getBillSummary = (
  query: BillSummaryQuery,
  clientRole?: BillClientRole
): AxiosPromise<{
  data?: BillSummaryVo;
}> => {
  return request({
    url: `${baseUrl}/bill/summary`,
    method: 'get',
    params: query,
    headers: roleHeaders(clientRole)
  });
};

/**
 * @date 2026-07-28
 * @author 姚磊
 * 账期用量明细列表（详情页表格）
 * GET /data-trade/bill/detail/list
 * @param clientRole 端身份：使用方中心传 'BuyerUser'，不传则按当前用户角色自动判定
 */
export const getBillUsageDetailList = (
  query: BillUsageDetailQuery,
  clientRole?: BillClientRole
): AxiosPromise<{
  rows?: BillUsageDetailVo[];
  total?: number;
}> => {
  return request({
    url: `${baseUrl}/bill/detail/list`,
    method: 'get',
    params: query,
    headers: roleHeaders(clientRole)
  });
};

/**
 * @date 2026-07-28
 * @author 姚磊
 * 使用方/提供方信息弹框（buyerId 与 sellerCompanyNo 二选一）
 * GET /data-trade/bill/subjectInfo
 * @param clientRole 端身份：使用方中心传 'BuyerUser'，不传则按当前用户角色自动判定
 */
export const getBillBuyerInfo = (
  query: BillBuyerInfoQuery,
  clientRole?: BillClientRole
): AxiosPromise<{
  data?: BillBuyerInfoVo;
}> => {
  return request({
    url: `${baseUrl}/bill/subjectInfo`,
    method: 'get',
    params: query,
    headers: roleHeaders(clientRole)
  });
};

/**
 * @date 2026-08-04
 * @author 姚磊
 * 【买方-上传支付凭证】弹窗回显（买方专属接口）
 * GET /data-trade/bill/payInfo/{billId}
 */
export const getBillPayInfo = (
  billId: number | string
): AxiosPromise<{
  data?: BillPayInfoVo;
}> => {
  return request({
    url: `${baseUrl}/bill/payInfo/${billId}`,
    method: 'get',
    headers: { 'client-role': 'BuyerUser' }
  });
};

/**
 * @date 2026-08-04
 * @author 姚磊
 * 【买方-上传支付凭证】提交（买方专属接口）
 * POST /data-trade/bill/voucher/buyer
 */
export const uploadBuyerBillVoucher = (data: UploadBuyerBillVoucherForm): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/bill/voucher/buyer`,
    method: 'post',
    data,
    headers: {
      repeatSubmit: false,
      'client-role': 'BuyerUser'
    }
  });
};

/**
 * @date 2026-08-04
 * @author 姚磊
 * 【卖方-支付服务费】弹窗回显
 * GET /data-trade/bill/sellerPayInfo/{billId}
 */
export const getBillSellerPayInfo = (
  billId: number | string
): AxiosPromise<{
  data?: BillSellerPayInfoVo;
}> => {
  return request({
    url: `${baseUrl}/bill/sellerPayInfo/${billId}`,
    method: 'get'
  });
};

/**
 * @date 2026-08-04
 * @author 姚磊
 * 【卖方-支付服务费】提交服务费支付凭证
 * POST /data-trade/bill/voucher/seller
 */
export const uploadSellerBillVoucher = (data: UploadSellerBillVoucherForm): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/bill/voucher/seller`,
    method: 'post',
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * @date 2026-08-05
 * @author 姚磊
 * 【卖方-确认支付凭证】弹窗回显
 * GET /data-trade/bill/sellerConfirmInfo/{billId}
 */
export const getBillSellerConfirmInfo = (
  billId: number | string
): AxiosPromise<{
  data?: BillSellerConfirmInfoVo;
}> => {
  return request({
    url: `${baseUrl}/bill/sellerConfirmInfo/${billId}`,
    method: 'get'
  });
};

/**
 * @date 2026-08-05
 * @author 姚磊
 * 【卖方-确认支付凭证】确认通过
 * POST /data-trade/billAudit/approve
 */
export const approveBillAudit = (data: BillVoucherAuditHandleForm) => {
  return request({
    url: `${baseUrl}/billAudit/approve`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-08-05
 * @author 姚磊
 * 【卖方-确认支付凭证】驳回
 * POST /data-trade/billAudit/reject
 */
export const rejectBillAudit = (data: BillVoucherAuditHandleForm) => {
  return request({
    url: `${baseUrl}/billAudit/reject`,
    method: 'post',
    data
  });
};
