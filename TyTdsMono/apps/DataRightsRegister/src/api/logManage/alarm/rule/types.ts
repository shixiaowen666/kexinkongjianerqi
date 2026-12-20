/**
 * 标题：      api/logManage/alarm/rule/types.ts
 * 功能：      告警规则 类型定义
 * 说明：      基础支撑平台-日志管理-日志告警-告警规则（对齐 RemoteAlertRuleVo / RemoteAlertRuleBo）
 * 当前版本：  1.2
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：按原型补充列表/表单/详情类型
 *   -  2026-08-11：通知多选、重复通知间隔
 *   -  2026-08-13：联调对齐 /basic-support/alert/rule 字段
 *   -  2026-08-13：serviceCodes 改为 string[]；选全部时传字典全部服务
 *   -  2026-08-13：兼容接口返回 serviceCode 单值
 *   -  2026-08-13：notifyReceivers 使用字符串 ID，避免雪花精度丢失
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 告警级别 */
export type AlarmLevelEnum = 'P0' | 'P1' | 'P2' | 'P3' | 'P4';

/** 比较运算符（接口值） */
export type CompareOperatorEnum = 'GT' | 'GE' | 'LT' | 'LE' | 'EQ' | 'NE';

/** 采集源范围 */
export type SourceScopeEnum = 'ALL' | 'INCLUDE' | 'EXCLUDE';

/** 判定模式 */
export type EvaluationModeEnum = 'DURATION' | 'WINDOW';

/** 告警规则列表查询参数（GET /alert/rule/list） */
export interface AlarmRuleQuery {
  /** 规则名称 */
  ruleName?: string;
  /** 指标编码 */
  metricCode?: string;
  /** 采集源范围 */
  sourceScope?: SourceScopeEnum | string;
  /** 采集源 */
  serviceCode?: string;
  /** 告警级别 */
  alertLevel?: AlarmLevelEnum | string;
  /** 创建开始时间 */
  startTime?: string;
  /** 创建结束时间 */
  endTime?: string;
  pageNum: number;
  pageSize: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 告警规则列表项 / 详情（RemoteAlertRuleVo） */
export interface AlarmRuleVo {
  id: string | number;
  ruleName: string;
  metricCode: string;
  metricName?: string;
  sourceScope?: SourceScopeEnum | string;
  /**
   * 采集源编码（文档为数组 serviceCodes；
   * 实际列表/详情可能返回单值 serviceCode）
   */
  serviceCodes?: string[] | string;
  /** 实际接口常见单值字段 */
  serviceCode?: string;
  evaluationMode?: EvaluationModeEnum | string;
  operator?: CompareOperatorEnum | string;
  thresholdValue?: number;
  thresholdUnit?: string;
  durationMinutes?: number;
  calculationWindowMinutes?: number;
  alertLevel?: AlarmLevelEnum | string;
  notifyEnabled?: number;
  /** 通知渠道，可能为 JSON 字符串或数组 */
  notifyChannels?: string | string[];
  /** 通知接收人，可能为 JSON 字符串或数组（雪花 ID 需按字符串处理） */
  notifyReceivers?: string | Array<string | number>;
  notifyMessage?: string;
  notifyRepeatIntervalMinutes?: number;
  /** 规则状态：0停用 1启用 */
  status?: number;
  version?: number;
  createTime?: string;
  updateTime?: string;
  createdBy?: string;
  updatedBy?: string;
}

/** 页面表单模型（提交前转换为 RemoteAlertRuleBo） */
export interface AlarmRuleForm {
  id?: string | number;
  ruleName: string;
  metricCode: string;
  alertLevel: AlarmLevelEnum | '';
  operator: CompareOperatorEnum | '';
  thresholdValue: number | undefined;
  durationMinutes: number | undefined;
  calculationWindowMinutes: number | undefined;
  /**
   * 采集源多选：
   * - 含 ALL 表示全部（提交时展开为字典全部服务编码）
   * - 其余为具体 serviceCode
   */
  serviceCodes: string[];
  notifyMessage: string;
  /** 通知方式（含 NONE） */
  notifyChannels: string[];
  /** 通知对象用户 ID（字符串，兼容雪花 ID） */
  notifyReceivers: string[];
  notifyRepeatIntervalMinutes: number | undefined;
  status?: number;
}

/** 新增/修改请求体（RemoteAlertRuleBo） */
export interface AlarmRuleBo {
  id?: string | number;
  ruleName: string;
  metricCode: string;
  sourceScope: SourceScopeEnum | string;
  /** 采集源列表（选全部时传字典全部服务） */
  serviceCodes: string[];
  evaluationMode: EvaluationModeEnum | string;
  operator: CompareOperatorEnum | string;
  thresholdValue: number;
  thresholdUnit: string;
  durationMinutes?: number;
  calculationWindowMinutes?: number;
  alertLevel: AlarmLevelEnum | string;
  notifyEnabled: number;
  notifyChannels?: string[];
  /** 通知接收人用户 ID（字符串，兼容雪花 ID） */
  notifyReceivers?: string[];
  notifyMessage?: string;
  notifyRepeatIntervalMinutes?: number;
}

/** 列表接口返回（解包后） */
export interface AlarmRuleListResult {
  rows: AlarmRuleVo[];
  total: number;
}
