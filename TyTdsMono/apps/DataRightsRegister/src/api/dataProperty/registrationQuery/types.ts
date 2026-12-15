/**
 * 登记查询相关类型定义
 */

/**
 * 登记查询请求参数
 */
export interface RegistrationQueryParams {
  /** 关键字搜索（申请人、数据名称、登记编号等） */
  keyword?: string;
  /** 资产类型 */
  assetType?: string;
  /** 登记类型 */
  registrationType?: string;
  /** 开始日期 */
  startDate?: string;
  /** 结束日期 */
  endDate?: string;
  /** 当前页码 */
  pageNum?: number;
  /** 每页条数 */
  pageSize?: number;
  /** 排序字段 */
  orderByColumn?: string;
  /** 排序方式 asc/desc */
  isAsc?: string;
}

/**
 * 登记记录信息
 */
export interface RegistrationRecord {
  /** 登记记录主键 */
  id: string | number;
  /** 申请人 */
  applicant: string;
  /** 资产类型 */
  assetType: string;
  /** 数据名称 */
  dataName: string;
  /** 登记编号 */
  registrationNo: string;
  /** 登记类型 */
  registrationType: string;
  /** 登记时间 */
  registrationTime: string;
  /** 登记状态 */
  status?: string;
  /** 备注 */
  remark?: string;
}

/**
 * 分页响应数据
 */
export interface RegistrationQueryResponse {
  /** 总记录数 */
  total: number;
  /** 数据列表 */
  rows: RegistrationRecord[];
  /** 状态码 */
  code?: number;
  /** 消息 */
  msg?: string;
}
