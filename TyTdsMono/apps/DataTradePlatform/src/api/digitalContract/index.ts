/**
 * 标题：index.ts
 * 功能：数字合约API接口
 * 说明：提供数字合约相关的接口请求方法
 * 当前版本：1.0
 * 创建信息：Created by 李杰 on 2026-08-05
 */

import request from '@/utils/request';
import type { TraderOrderContractVo } from './types';

/**
 * 根据合约标识查询合约信息
 * @param contractNo 合约标识
 * @returns Promise<TraderOrderContractVo>
 */
export const getContractByNo = (contractNo: string) => {
  return request<TraderOrderContractVo>({
    url: `/data-trade/contract/contractNo/${contractNo}`,
    method: 'get'
  });
};
