/*
 * 标题：      orderManage/index.ts
 * 功能：      订单管理 API
 * 开发信息：   Created by 李杰 2026-07-08
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-15：根据真实接口文档更新API函数
 *   - 2026-07-15：新增获取订单详情接口
 *   - 2026-07-16：修复industryCatCodes数组参数序列化问题
 *   - 2026-07-18：新增上传支付凭证接口
 *   - 2026-07-18：更新fileType枚举值，买方payment_buyer，卖方payment_seller
 *   - 2026-07-27：更新上传支付凭证接口，支持service_fee_seller类型，根据类型使用不同字段名
 */
import request from '@/utils/request';
import type { TraderOrderListResult, TraderOrderQuery, TraderOrderVo } from './types';

/**
 * 文件类型枚举
 */
export enum FileType {
  /** 买方支付凭证 */
  PAYMENT_BUYER = 'payment_buyer',
  /** 卖方支付凭证 */
  PAYMENT_SELLER = 'payment_seller',
  /** 卖方服务费凭证 */
  SERVICE_FEE_SELLER = 'service_fee_seller'
}

/**
 * 上传支付凭证参数
 */
export interface UploadPaymentVoucherParams {
  /** 服务费凭证文件（可选，直接上传二进制文件时使用） */
  serviceFeeFile?: File;
  /** 支付凭证文件（可选，直接上传二进制文件时使用） */
  paymentFile?: File;
  /** 服务费凭证OSS ID（可选，文件已上传到OSS时使用） */
  serviceFeeOssId?: string;
  /** 支付凭证OSS ID（可选，文件已上传到OSS时使用） */
  paymentOssId?: string;
  /** 订单ID（必填，字符串格式避免精度丢失） */
  orderId: string;
  /** 订单编号（可选） */
  orderNo?: string;
  /** 角色类型（必填）：buyer-买方 | seller-卖方 */
  partyRole: 'buyer' | 'seller';
  /** 文件类型（可选，支付凭证按角色上传时由后端自动落类型，可不传） */
  fileType?: FileType | string;
  /** 备注（可选，用户填写的银行流水号、转账备注、发票信息等） */
  remark?: string;
}

/**
 * 获取订单列表（买方）
 * @description 买方查看订单列表，通过 client-role 请求头标识买方身份
 */
export const fetchTraderOrderList = (query: TraderOrderQuery) => {
  return request<TraderOrderListResult>({
    url: '/data-trade/traderOrder/list',
    method: 'get',
    params: query,
    headers: {
      'client-role': 'BuyerUser'
    },
    paramsSerializer: {
      indexes: null // 数组参数不使用索引，格式: industryCatCodes=1&industryCatCodes=2
    }
  });
};

/**
 * 获取订单详情（买方）
 * @param orderId 订单ID
 * @description 买方查看订单详情，通过 client-role 请求头标识买方身份
 */
export const fetchTraderOrderDetail = (orderId: number | string) => {
  return request<TraderOrderVo>({
    url: `/data-trade/traderOrder/${orderId}`,
    method: 'get',
    headers: {
      'client-role': 'BuyerUser'
    }
  });
};

/**
 * 上传支付凭证（买方/卖方）
 * @description
 * **支持两种上传方式：**
 * 1. 直接上传文件：传 serviceFeeFile/paymentFile (File对象)，会添加到 FormData 的 serviceFeeOssId/paymentOssId 字段
 * 2. 提交已上传的OSS ID：传 serviceFeeOssId/paymentOssId (字符串)，会添加到 FormData 的 serviceFeeOssId/paymentOssId 字段
 *
 * 买方（partyRole=buyer）：全款须同时上传 serviceFeeFile + paymentFile；
 *                       预付款/按量计费仅须 paymentFile（服务费可选）。
 * 卖方（partyRole=seller）：仅全款上传 serviceFeeFile；预付款/按量计费无需卖方上传。
 * 凭证齐备后订单状态→5，并自动发起 orderVoucherAudit。
 *
 * @param params 上传参数
 * @param params.serviceFeeFile 服务费凭证文件（可选，直接上传时使用）
 * @param params.paymentFile 支付凭证文件（可选，直接上传时使用）
 * @param params.serviceFeeOssId 服务费凭证OSS ID（可选，文件已上传时使用）
 * @param params.paymentOssId 支付凭证OSS ID（可选，文件已上传时使用）
 * @param params.orderId 订单ID（必填，字符串格式）
 * @param params.orderNo 订单编号（可选）
 * @param params.partyRole 角色类型（必填）：buyer-买方 | seller-卖方
 * @param params.fileType 文件类型（可选，由后端根据角色自动判断）
 * @returns Promise<any>
 */
/**
 * 规范化 OSS ID。
 * 部分详情接口历史数据会把 preview URL 返回到 ossId 字段，提交时需要取 URL
 * 最后一段真正的 OSS 主键，不能把完整 URL 直接传给后端 Long 字段。
 */
export const normalizeOssId = (value?: string | number | File) => {
  if (value == null || value instanceof File) return '';

  const text = String(value).trim();
  if (!text) return '';

  const lastPathSegment = text.split(/[/?#]/).filter(Boolean).pop() || '';
  return /^\d+$/.test(lastPathSegment) ? lastPathSegment : '';
};

export const uploadPaymentVoucher = (params: UploadPaymentVoucherParams) => {
  // 构建 JSON 请求体
  const requestBody: Record<string, any> = {
    orderId: params.orderId,
    partyRole: params.partyRole
  };

  if (params.orderNo) {
    requestBody.orderNo = params.orderNo;
  }

  if (params.fileType) {
    requestBody.fileType = params.fileType;
  }

  if (params.remark !== undefined && params.remark !== null && params.remark !== '') {
    requestBody.remark = params.remark;
  }

  // 添加文件相关参数（ossId 字符串）
  if (params.serviceFeeFile) {
    requestBody.serviceFeeOssId = params.serviceFeeFile;
  } else {
    const serviceFeeOssId = normalizeOssId(params.serviceFeeOssId);
    if (serviceFeeOssId) {
      requestBody.serviceFeeOssId = serviceFeeOssId;
    }
  }

  if (params.paymentFile) {
    requestBody.paymentOssId = params.paymentFile;
  } else {
    const paymentOssId = normalizeOssId(params.paymentOssId);
    if (paymentOssId) {
      requestBody.paymentOssId = paymentOssId;
    }
  }

  return request({
    url: '/data-trade/orderFile/upload',
    method: 'post',
    data: requestBody
  });
};

/**
 * 买方取消订单参数（对应后端 OrderVoucherAuditBo，取消场景仅需 orderId）
 */
export interface CancelTraderOrderParams {
  /** 订单ID（必填） */
  orderId: number | string;
  /** 订单编号（可选） */
  orderNo?: string;
  /** 备注（可选） */
  auditRemark?: string;
}

/**
 * 买方取消订单
 * @param params 取消参数（orderId 必填）
 * @description 仅买方本人、且订单处于"卖方审核中(0)"时可取消；成功后订单状态变为 -2（订单终止）
 *              接口：POST /data-trade/traderOrder/cancel
 */
export const cancelTraderOrder = (params: CancelTraderOrderParams | number | string) => {
  const body: CancelTraderOrderParams = typeof params === 'object' ? params : { orderId: params };
  return request({
    url: '/data-trade/traderOrder/cancel',
    method: 'post',
    data: body,
    headers: {
      'client-role': 'BuyerUser'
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
