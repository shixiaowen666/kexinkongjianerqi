/*
 * 标题：      agreement.ts
 * 功能：      订单合同上传 API
 * 开发信息：   Created by 李杰 2026-07-18
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-18：新增合同上传接口
 *   - 2026-07-20：接口传参调整，去掉 file，改为传 ossId（文件先经通用上传接口拿到 ossId 再提交）
 */
import request from '@/utils/request';

/**
 * 合同上传参数
 */
export interface UploadAgreementParams {
  /** OSS 文件 ID（必填，由通用上传接口返回） */
  ossId: string | number;
  /** 订单ID（必填，字符串格式避免精度丢失） */
  orderId: string;
  /** 订单编号 */
  orderNo?: string;
  /** 角色：buyer-买方；seller-卖方（必填） */
  partyRole: 'buyer' | 'seller';
}

/**
 * 上传订单合同
 * @description 买方或卖方提交线下签署的合同（文件已通过通用上传接口上传，这里只提交 ossId）
 * @param params 上传参数
 * @returns Promise<void>
 */
export const uploadAgreement = (params: UploadAgreementParams) => {
  return request<void>({
    url: '/data-trade/agreement/upload',
    method: 'post',
    data: {
      orderId: params.orderId,
      orderNo: params.orderNo,
      partyRole: params.partyRole,
      ossId: params.ossId
    }
  });
};
/**
 * 服务费调整流程校验返回值
 */
export interface ServiceFeeChangeCheckResult {
  /** 是否需要弹窗确认。true：存在在途服务费调整流程，签署将作废该流程；false：无需确认 */
  needConfirm: boolean;
}

/**
 * 通用响应包装
 */
export interface ApiResponse<T> {
  code: number;
  msg: string;
  data: T;
}

/**
 * 签署线下合同前置校验：是否存在在途的服务费调整流程
 * @description 提交签署接口前调用；needConfirm 为 true 时需弹窗确认后再提交签署
 * @param orderId 订单ID（字符串格式避免精度丢失）
 * @param partyRole 角色：buyer-买方；seller-卖方
 */
export const serviceFeeChangeCheck = (orderId: string, partyRole: 'buyer' | 'seller') => {
  return request<ApiResponse<ServiceFeeChangeCheckResult>>({
    url: `/data-trade/agreement/serviceFeeChangeCheck/${orderId}`,
    method: 'get',
    params: { partyRole }
  });
};
