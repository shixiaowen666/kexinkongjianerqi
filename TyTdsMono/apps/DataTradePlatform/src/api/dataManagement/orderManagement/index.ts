/**
 * 标题：      orderManagement/index.ts
 * 功能：      订单管理 API
 * 说明：      订单合同相关接口
 * 当前版本：  1.0
 * 创建信息：  Created by 李杰 on 2026-07-23
 * 修改记录：
 * 修改人：    李杰
 *   - 2026-06-18：创建订单管理API文件，包含确认合同信息回显和提交接口
 *   - 2026-07-30：新增订单详情查询接口
 *   - 2026-07-30：新增订单开通接口
 *   - 2026-07-30：新增数字合约签署前置查询接口
 */
import request from '@/utils/request';
import type {
  TraderOrderAgreementResult,
  AgreementConfirmDto,
  RVoid,
  OrderOpenParams,
  RDigitalContractSignGuideVo,
  CreateDigitalContractParams,
  RDigitalContractSignVo
} from './types';

const baseUrl = '/data-trade/agreement';

/**
 * 查询订单详情（卖方）
 * GET /data-trade/traderOrder/{id}
 * @param id 订单ID
 * @returns 订单详情信息
 */
export const getMerchantOrderDetail = (id: string | number) => {
  return request({
    url: `/data-trade/traderOrder/${id}`,
    method: 'get',
    headers: {
      'client-role': 'MerchantUser'
    }
  });
};

/**
 * 确认合同信息回显
 * GET /data-trade/agreement/confirmInfo/{orderId}
 * @param orderId 订单ID
 * @param clientRole 客户端角色：BuyerUser(买方) | MerchantUser(卖方)
 * @returns 合同信息
 */
export const getAgreementConfirmInfo = (orderId: number | string, clientRole?: 'BuyerUser' | 'MerchantUser'): Promise<TraderOrderAgreementResult> => {
  return request({
    url: `${baseUrl}/confirmInfo/${orderId}`,
    method: 'get',
    headers: clientRole ? { 'client-role': clientRole } : undefined
  });
};

/**
 * 确认合同信息提交
 * POST /data-trade/agreement/confirmInfo/submit
 * @param data 合同确认信息
 * @param clientRole 客户端角色：BuyerUser(买方) | MerchantUser(卖方)
 * @returns 提交结果
 */
export const confirmAgreement = (data: AgreementConfirmDto, clientRole?: 'BuyerUser' | 'MerchantUser'): Promise<RVoid> => {
  return request({
    url: `${baseUrl}/confirmInfo/submit`,
    method: 'post',
    data,
    headers: clientRole ? { 'client-role': clientRole } : undefined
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

/**
 * 订单开通（卖方）
 * POST /data-trade/traderOrder/open
 * @description 订单开通（状态 8 → 9）。待开通订单由卖方开通为已开通。
 * @param params 开通参数
 * @returns 开通结果
 */
export const openOrder = (params: OrderOpenParams): Promise<RVoid> => {
  return request({
    url: '/data-trade/traderOrder/open',
    method: 'post',
    data: params,
    headers: {
      'client-role': 'MerchantUser'
    }
  });
};

/**
 * 签署数字合约前置查询（供前端按角色跳转）
 * GET /data-trade/contract/sign/guide/{orderId}
 * @description 返回合约状态；草稿态同时返回合约编号。合约不存在返回 null。后端不判断买卖方，前端自行决定跳转。
 * @param orderId 订单ID
 * @param partyRole 参与方角色：buyer-买方，seller-卖方
 * @returns 合约状态和合约编号
 */
export const getContractSignGuide = (orderId: string | number, partyRole?: 'buyer' | 'seller'): Promise<RDigitalContractSignGuideVo> => {
  return request({
    url: `/data-trade/contract/sign/guide/${orderId}`,
    method: 'get',
    params: {
      ...(partyRole ? { partyRole } : {}),
      pageAccessIp: window.location.hostname
    }
  });
};

/**
 * 创建数字合约（对接京东数字合约服务）
 * POST /data-trade/contract/sign
 * @description 调用对方 API 创建空白合约，返回合约标识与编辑跳转地址
 * @param params 创建参数（包含订单信息）
 * @returns 合约编号和编辑页地址
 */
export const createDigitalContract = (params: CreateDigitalContractParams): Promise<RDigitalContractSignVo> => {
  return request({
    url: '/data-trade/contract/sign',
    method: 'post',
    data: {
      ...params,
      pageAccessIp: window.location.hostname
    }
  });
};
