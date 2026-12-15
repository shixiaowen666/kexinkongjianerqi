/**
 * 标题：index.ts
 * 功能：数字合约 API
 * 说明：数据产品交付平台；按合约标识查询数字合约详情
 * 当前版本：1.0
 * 创建信息：Created by 郭旭东 on 2026-09-10
 * 修改记录：
 *   - 2026-09-10：从数据交易平台迁移
 */

import request from '@/utils/request';

/**
 * 根据合约标识查询合约信息
 * @param contractNo 合约标识
 */
export const getContractByNo = (contractNo: string) => {
  return request({
    url: `/data-delivery/contract/contractNo/${encodeURIComponent(contractNo)}`,
    method: 'get'
  });
};
