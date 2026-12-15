/**
 * 标题：      contract/template/types.ts
 * 功能：      合同模板管理类型定义
 * 说明：      对接合同模板 list / add / update / detail / count 等接口
 * 开发信息：   Updated 2026-07-15
 */

/** 状态：0草稿 1已发布 */
export const CONTRACT_TEMPLATE_STATUS = {
  DRAFT: '0',
  PUBLISHED: '1'
} as const;

/** 上架/下架（changeStatus 接口）：0上架 1下架 */
export const CONTRACT_TEMPLATE_SHELF_ACTION = {
  SHELF_ON: 0,
  SHELF_OFF: 1
} as const;

/** 来源：0管理员 1数商 */
export const CONTRACT_TEMPLATE_SOURCE = {
  ADMIN: '0',
  MERCHANT: '1'
} as const;

export type ContractTemplateStatusValue = (typeof CONTRACT_TEMPLATE_STATUS)[keyof typeof CONTRACT_TEMPLATE_STATUS];

export type ContractTemplateSourceValue = (typeof CONTRACT_TEMPLATE_SOURCE)[keyof typeof CONTRACT_TEMPLATE_SOURCE];

/** 列表查询入参 */
export interface ContractTemplateListQuery {
  /** 合同名称 */
  templateName?: string;
  /** 合同模板编号 */
  templateNo?: string;
  /** 状态：0草稿 1已发布 */
  status?: string;
  /** 来源：0管理员 1数商 */
  sourceType?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 列表 VO */
export interface DtContractTemplateVo {
  createByName?: string;
  /** 主键，使用字符串避免大整数精度丢失 */
  id?: string | number;
  templateNo?: string;
  templateName?: string;
  /** 类型（字典 dt_contract_template_type） */
  templateType?: string;
  fileName?: string;
  /** 合同文件（存 OSS ID） */
  fileUrlOssId?: string;
  /** 详情接口附带的 OSS 文件访问地址（fileUrlOssId 对应 FileUrl） */
  fileUrlOssIdFileUrl?: string;
  /** 兼容其它可能返回的文件访问地址 */
  fileUrl?: string;
  /** 状态（0草稿 1已发布） */
  status?: string;
  /** 来源（0管理员 1数商） */
  sourceType?: string;
  reserve1?: string;
  reserve2?: string;
  reserve3?: string;
  reserve4?: string;
  reserve5?: string;
  createCompanyId?: number | string;
  remark?: string;
  /** 兼容可能返回的展示字段 */
  createTime?: string;
  creator?: string;
}

/** 分页响应 */
export interface ContractTemplateListResult {
  total: number;
  rows: DtContractTemplateVo[];
  code?: number;
  msg?: string;
}

/**
 * 来源 Tab 统计结果
 * value：全部数量；value${枚举}：对应该来源字典项数量（如 value0、value1）
 */
export type ContractTemplateCountData = {
  value?: number;
} & Record<string, number | undefined>;

/** 来源 Tab 统计查询入参（不含分页与来源） */
export type ContractTemplateCountQuery = Omit<ContractTemplateListQuery, 'sourceType' | 'pageNum' | 'pageSize' | 'orderByColumn' | 'isAsc'>;

/** 新增/修改合同模板入参 */
export interface ContractTemplateFormPayload {
  /** 主键（修改时必需，字符串避免大整数精度丢失） */
  id?: string;
  createDept?: number;
  createBy?: number;
  createTime?: string;
  updateBy?: number;
  updateTime?: string;
  params?: Record<string, unknown>;
  templateNo?: string;
  /** 合同名称（必需） */
  templateName: string;
  /** 类型字典 dt_contract_template_type（必需） */
  templateType: string;
  /** 合同文件名（必需） */
  fileName: string;
  /** 合同文件 OSS ID（必需） */
  fileUrlOssId: string;
  /** 状态：0草稿 1已发布 */
  status?: string;
  /** 来源字典：0管理员 1数商（必需） */
  sourceType: string;
  reserve1?: string;
  reserve2?: string;
  reserve3?: string;
  reserve4?: string;
  reserve5?: string;
  createCompanyId?: number;
  remark?: string;
}
