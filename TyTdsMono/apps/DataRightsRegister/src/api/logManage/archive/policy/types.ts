/**
 * 标题：      api/logManage/archive/policy/types.ts
 * 功能：      清理策略 类型定义
 * 说明：      基础支撑平台-日志管理-清理归档-清理策略（对齐 SysLogCleanStrategy*）
 * 当前版本：  1.1
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：按原型补充策略/执行记录类型
 *   -  2026-08-13：联调对齐 /basic-support/logCleanStrategy* 字段
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 清理策略列表查询 */
export interface CleanupPolicyQuery {
  /** 策略名称 */
  strategyName?: string;
  /** 日志类型 / 适用范围 */
  logType?: string;
  /** 状态（0正常 1停用） */
  status?: string;
  /** 执行类型 DAY / WEEK */
  executeType?: string;
  pageNum: number;
  pageSize: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 清理策略表单 / 提交体 */
export interface CleanupPolicyForm {
  cleanStrategyId?: string | number;
  /** 策略名称 */
  strategyName: string;
  /** 日志类型（clean_log_type） */
  logType: string;
  /** 清理条件类型：0 保留期限 / 1 存储阈值 */
  cleanConditionType: string;
  /** 保留天数或百分比 */
  configValue: number | undefined;
  /** 执行类型 DAY / WEEK */
  executeType: string;
  /** 周几（WEEK 必填） */
  weekDay?: number;
  /** 执行时间 HH:mm:ss */
  executeTime: string;
  /** 清理条件说明 */
  description: string;
  /** 状态（0正常 1停用） */
  status?: string;
}

/** 清理策略列表项 / 详情（SysLogCleanStrategyVo） */
export interface CleanupPolicyVo {
  cleanStrategyId: string | number;
  strategyName: string;
  logType: string;
  /** 状态（0正常 1停用） */
  status: string;
  executeType: string;
  weekDay?: number;
  executeTime?: string;
  cleanConditionType?: string;
  configValue?: number;
  lastExecuteTime?: string;
  lastExecuteStatus?: string;
  description?: string;
  jobId?: number;
}

/** 清理执行记录查询 */
export interface CleanupExecRecordQuery {
  cleanStrategyName?: string;
  logType?: string;
  executeType?: string;
  executeStaus?: string;
  params?: Record<string, any>;
  pageNum: number;
  pageSize: number;
}

/** 清理执行记录（SysLogCleanStrategyRecordVo） */
export interface CleanupExecRecordVo {
  cleanStrategyRecordId: string | number;
  cleanStrategyName?: string;
  logType?: string;
  cleanStrategyId?: string | number;
  description?: string;
  executeType?: string;
  cleanLogCount?: number;
  releaseSpace?: number;
  executeTime?: string;
  /** 执行状态 0成功 1失败（接口字段拼写为 executeStaus） */
  executeStaus?: string;
  remark?: string;
}

export interface CleanupPolicyListResult {
  rows: CleanupPolicyVo[];
  total: number;
}

export interface CleanupExecRecordListResult {
  rows: CleanupExecRecordVo[];
  total: number;
}
