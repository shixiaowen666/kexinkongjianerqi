/*
 * 标题：      contractTemplate/types.ts
 * 功能：      合同模版类型定义
 * 开发信息：   Created by 李杰 2026-07-16
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-16：创建合同模版类型定义
 */

/**
 * 合同模版查询参数
 */
export interface ContractTemplateQuery {
  templateNo?: string; // 合同模版编号
  templateName?: string; // 合同名称
  templateType?: string; // 类型（字典 dt_contract_template_type）
  industry?: string; // 行业（行业编码）
  status?: string; // 状态（0草稿 1已发布）
  sourceType?: string; // 来源（0管理员 1数商）
  pageSize?: number; // 分页大小
  pageNum?: number; // 当前页数
  orderByColumn?: string; // 排序列
  isAsc?: string; // 排序方向
}

/**
 * 合同模版视图对象
 */
export interface ContractTemplateVo {
  id: number | string; // 主键ID
  templateNo?: string; // 合同模版编号
  templateName?: string; // 合同名称
  year?: number; // 年份
  templateType?: string; // 类型
  industry?: string; // 行业
  fileName?: string; // 合同文件名
  fileUrlOssId?: string; // 合同文件OSS ID
  status?: string; // 状态（0草稿 1已发布）
  sourceType?: string; // 来源
  createCompanyId?: number; // 创建公司id
  remark?: string; // 备注
}

/**
 * 分页数据
 */
export interface TableDataInfo<T> {
  total: number;
  rows: T[];
  code?: number;
  msg?: string;
}
