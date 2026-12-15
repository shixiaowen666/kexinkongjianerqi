/*
 * 标题：      merchantCenter/orderManage/index.ts
 * 功能：      卖方订单管理 API
 * 开发信息：   Created by 李杰 2026-07-16
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-16：创建卖方订单管理API，复用买方接口
 *   - 2026-07-16：修复industryCatCodes数组参数序列化问题
 *   - 2026-07-16：新增卖方订单审核接口
 *   - 2026-07-18：导出上传支付凭证接口和相关类型
 *   - 2026-07-18：新增卖方确认支付凭证接口，完成前端页面集成
 */
import request from '@/utils/request';
import type { TraderOrderListResult, TraderOrderQuery, TraderOrderVo } from '@/api/userCenter/orderManage/types';

// 导出上传凭证相关类型和接口，买卖方共用
export { FileType, uploadPaymentVoucher } from '@/api/userCenter/orderManage';
export type { UploadPaymentVoucherParams } from '@/api/userCenter/orderManage';

/**
 * 获取卖方订单列表
 * @description 卖方查看订单列表，通过 client-role 请求头标识卖方身份
 */
export const fetchSellerOrderList = (query: Omit<TraderOrderQuery, 'userType'>) => {
  return request<TraderOrderListResult>({
    url: '/data-trade/traderOrder/list',
    method: 'get',
    params: query,
    headers: {
      'client-role': 'MerchantUser'
    },
    paramsSerializer: {
      indexes: null // 数组参数不使用索引，格式: industryCatCodes=1&industryCatCodes=2
    }
  });
};

/**
 * 获取卖方订单详情
 * @param orderId 订单ID
 * @description 卖方查看订单详情，通过 client-role 请求头标识卖方身份
 */
export const fetchSellerOrderDetail = (orderId: number | string) => {
  return request<TraderOrderVo>({
    url: `/data-trade/traderOrder/${orderId}`,
    method: 'get',
    headers: {
      'client-role': 'MerchantUser'
    }
  });
};

/**
 * 卖方订单审核参数
 */
export interface SellerOrderAuditParams {
  orderId: number | string; // 订单ID (必填,支持字符串避免精度丢失)
  contractTemplateId: number | string; // 合同模板ID (必填)
  contractName: string; // 合同名称 (必填)
  signType: string; // 合同签署方式：1-线上合同；2-线下合同 (必填)
  approved: boolean; // 是否审核通过 (必填)
  auditRemark?: string; // 审核备注（驳回时建议填写,可选）
}

/**
 * 卖方订单审核
 * @param params 审核参数
 * @description 卖方对订单进行审核通过或驳回
 */
export const auditSellerOrder = (params: SellerOrderAuditParams) => {
  return request<void>({
    url: '/data-trade/traderOrder/sellerAudit',
    method: 'post',
    data: params
  });
};

/**
 * 卖方确认/驳回支付凭证参数
 */
export interface ConfirmPaymentParams {
  /** 订单ID（必填，字符串格式避免精度丢失） */
  orderId: string;
  /** 是否通过（必填，字符串类型："true"-确认通过, "false"-驳回） */
  approved: 'true' | 'false';
  /** 驳回原因（驳回时必填，确认时不传） */
  rejectReason?: string;
}

/**
 * 卖方确认/驳回支付凭证
 * @param params 确认或驳回参数
 * @param params.orderId 订单ID（必填，字符串格式）
 * @param params.approved 是否通过（必填，字符串类型："true"-确认通过, "false"-驳回）
 * @param params.rejectReason 驳回原因（驳回时必填，确认时不传）
 * @description
 * - 确认：传 orderId + approved="true"，卖方确认买方上传的支付凭证，确认后订单状态会更新
 * - 驳回：传 orderId + approved="false" + rejectReason，驳回后订单状态变为-3（凭证驳回），流程回到上传凭证环节
 * @returns Promise<void>
 */
export const confirmPayment = (params: ConfirmPaymentParams) => {
  return request<void>({
    url: '/data-trade/traderOrder/confirmPayment',
    method: 'post',
    data: params,
    headers: {
      'client-role': 'MerchantUser'
    }
  });
};

/**
 * 下载OSS对象存储文件
 * @param ossId OSS对象ID
 * @returns 文件blob
 */
export const downloadOssFile = (ossId: string | number) => {
  return request({
    url: `/resource/oss/download/${ossId}`,
    method: 'get',
    responseType: 'blob'
  });
};
