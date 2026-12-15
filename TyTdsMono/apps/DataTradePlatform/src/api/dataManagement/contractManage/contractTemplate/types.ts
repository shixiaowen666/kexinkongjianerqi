/**
 * 标题：      contractManage/contractTemplate/types.ts
 * 功能：      数商合同模版类型定义
 * 说明：      对接 /data-trade/contractTemplateByDataProvided 系列接口
 * 开发信息：   Updated 2026-07-15
 */

/** 列表状态：0下架 1已发布 */
export const MERCHANT_CONTRACT_TEMPLATE_STATUS = {
  OFF: '0',
  PUBLISHED: '1'
} as const;

/** 上架/下架（changeStatus）：0上架 1下架 */
export const MERCHANT_CONTRACT_TEMPLATE_SHELF_ACTION = {
  SHELF_ON: 0,
  SHELF_OFF: 1
} as const;

/** 来源：0管理员 1数商 */
export const MERCHANT_CONTRACT_TEMPLATE_SOURCE = {
  ADMIN: '0',
  MERCHANT: '1'
} as const;

/** 列表/查询入参 */
export interface MerchantContractTemplateListQuery {
  templateNo?: string;
  templateName?: string;
  templateType?: string;
  status?: string;
  /** 创建人姓名 */
  createByName?: string;
  sourceType?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 列表/详情 VO */
export interface MerchantContractTemplateVo {
  createByName?: string;
  id?: string | number;
  templateNo?: string;
  templateName?: string;
  /** 类型（字典 dt_contract_template_type） */
  templateType?: string;
  fileName?: string;
  fileUrlOssId?: string;
  fileUrlOssIdFileUrl?: string;
  fileUrl?: string;
  /** 状态（0下架 1已发布） */
  status?: string;
  /** 来源（0管理员 1数商） */
  sourceType?: string;
  createCompanyId?: number | string;
  createDept?: number | string;
  remark?: string;
  createTime?: string;
  creator?: string;
  reserve1?: string;
  reserve2?: string;
  reserve3?: string;
  reserve4?: string;
  reserve5?: string;
}

export interface MerchantContractTemplateListResult {
  total: number;
  rows: MerchantContractTemplateVo[];
  code?: number;
  msg?: string;
}

/** 新增/修改入参 */
export interface MerchantContractTemplateFormPayload {
  id?: string;
  templateNo?: string;
  templateName: string;
  templateType: string;
  fileName: string;
  fileUrlOssId: string;
  status?: string;
  sourceType: string;
  remark?: string;
}
