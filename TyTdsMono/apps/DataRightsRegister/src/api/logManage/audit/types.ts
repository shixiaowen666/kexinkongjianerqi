/**
 * 标题：      api/logManage/audit/types.ts
 * 功能：      日志审计 类型定义
 * 说明：      基础支撑平台-日志管理-日志审计（对齐 /operLog/audit/*、traceability）
 * 当前版本：  1.1
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：按原型补充审计列表/详情与操作追溯类型
 *   -  2026-08-14：联调对齐 RemoteOperLogVo 字段
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 审计列表查询（GET /operLog/audit/list） */
export interface AuditLogQuery {
  /** 操作人员 */
  operName?: string;
  /** 业务类型（0其它 1新增 2修改 3删除） */
  businessType?: number | string;
  /** 操作状态（0正常 1异常） */
  status?: number | string;
  /** 操作内容 */
  content?: string;
  logType?: number | string;
  source?: string;
  agreementType?: number | string;
  /** 日期等扩展参数（addDateRange） */
  params?: Record<string, any>;
  pageNum: number;
  pageSize: number;
}

/** 审计日志列表项 / 详情（RemoteOperLogVo / ExcelVo） */
export interface AuditLogVo {
  operId?: string | number;
  title?: string;
  businessType?: number | string;
  operName?: string;
  operIp?: string;
  operTime?: string;
  content?: string;
  status?: number | string;
  errorMsg?: string;
  operUrl?: string;
  requestMethod?: string;
  method?: string;
  operParam?: string;
  jsonResult?: string;
  costTime?: number;
  source?: string;
  agreementType?: number | string;
  logType?: number | string;
  eventType?: number | string;
  deptName?: string;
  operLocation?: string;
}

/** 操作追溯查询 */
export interface AuditTraceQuery {
  /** account -> operName；ip -> operIp */
  dimension: 'account' | 'ip' | string;
  target: string;
  beginTime?: string;
  endTime?: string;
  params?: Record<string, any>;
  pageNum?: number;
  pageSize?: number;
}

/** 操作追溯汇总 */
export interface AuditTraceSummaryVo {
  totalCount: number;
  ipCount: number;
  abnormalCount: number;
  resultTitle: string;
}

/** 操作追溯轨迹项 */
export interface AuditTraceItemVo {
  itemId: string | number;
  title: string;
  operateTime: string;
  ip: string;
  detail: string;
  isAbnormal: boolean;
}

/** 操作追溯结果 */
export interface AuditTraceResultVo {
  summary: AuditTraceSummaryVo;
  timeline: AuditTraceItemVo[];
}

export interface AuditLogListResult {
  rows: AuditLogVo[];
  total: number;
}
