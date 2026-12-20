/**
 * 标题：      api/logManage/alarm/record/types.ts
 * 功能：      告警记录 类型定义
 * 说明：      基础支撑平台-日志管理-日志告警-告警记录（对齐 RemoteAlertRecordVo / DetailVo）
 * 当前版本：  1.4
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：按原型补充列表/详情类型
 *   -  2026-08-11：详情补充通知方式、通知状态、通知明细
 *   -  2026-08-14：联调对齐查询参数
 *   -  2026-08-14：按最新 OAS 对齐 alertCode / triggerValue / notifyList 等字段
 *   -  2026-08-15：重发接口补充 receiverIds / forceAll
 *   -  2026-08-15：补充失败渠道详情类型
 *   -  2026-09-23：详情触发条件兼容 ruleDetail 快照 / 阈值字段
 *   -  2026-09-23：渠道 notifyStatus 对齐 0 失败 / 1 成功
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 告警级别 */
export type AlarmLevelEnum = 'P0' | 'P1' | 'P2' | 'P3' | 'P4';

/**
 * 通知汇总状态（接口：0未通知、1通知中、2全部成功、3部分成功、4全部失败、5无需通知）
 * 前端归一为语义编码
 */
export type AlarmNotifyStatusEnum = 'not_notified' | 'notifying' | 'all_success' | 'partial_success' | 'all_failed' | 'no_need';

/** 告警记录列表查询参数（GET /alert/record/list） */
export interface AlarmRecordQuery {
  ruleName?: string;
  metricCode?: string;
  serviceCode?: string;
  alertLevel?: AlarmLevelEnum | string;
  startTime?: string;
  endTime?: string;
  pageNum: number;
  pageSize: number;
  orderByColumn?: string;
  isAsc?: string;
}

/**
 * 通知投递明细（RemoteAlertRecordNotifyVo）
 * 单条渠道结果：notifyStatus 0失败 / 1成功
 */
export interface AlarmRecordNotifyVo {
  id?: string | number;
  channel?: string;
  /** 接收人展示名 */
  receiver?: string;
  /** 接收人 ID（重发指定接收人时使用） */
  receiverId?: string | number;
  /** 0 失败，1 成功 */
  notifyStatus?: number | string;
  failReason?: string;
  isResend?: boolean;
  notifyTime?: string;
}

/** 重新通知可选项（前端组装） */
export interface AlarmRenotifyOption {
  value: string;
  label: string;
  recipientName?: string;
  /** 接收人 ID，提交 receiverIds 用（对应 failed-detail.userId） */
  receiverId?: string | number;
  channels?: string[];
  forceAll?: boolean;
}

/**
 * 告警失败渠道详情单项
 * GET /alert/record/{recordId}/failed-detail → data[]
 */
export interface AlarmRecordFailedReceiverVo {
  /** 接收人 ID（提交 receiverIds） */
  userId?: string | number;
  /** 接收人名称 */
  username?: string | null;
  /** 失败渠道编码列表 */
  channels?: string[];
}

/** 告警失败渠道详情响应 data */
export type AlarmRecordFailedDetailVo = AlarmRecordFailedReceiverVo[];

/**
 * 手动重发告警通知请求体
 * POST /alert/record/{recordId}/retry
 * - receiverIds 空 + forceAll=false：重发所有失败渠道
 * - receiverIds 非空 + forceAll=false：重发指定接收人的失败渠道
 * - receiverIds 空 + forceAll=true：重发所有配置接收人的所有渠道
 * - receiverIds 非空 + forceAll=true：重发指定接收人的所有渠道
 */
export interface AlarmRecordRetryBody {
  receiverIds?: Array<string | number>;
  forceAll?: boolean;
}

/**
 * 告警记录列表项 / 详情
 * 列表：RemoteAlertRecordVo；详情：RemoteAlertRecordDetailVo
 */
export interface AlarmRecordVo {
  id?: string | number;
  /** 告警唯一编码 */
  alertCode?: string;
  ruleId?: string | number;
  ruleName?: string;
  /** 告警规则详情 / 触发条件快照（文案或规则 JSON） */
  ruleDetail?: string | Record<string, unknown>;
  /** 比较运算符（详情可能直接带回规则字段） */
  operator?: string;
  /** 阈值（详情可能直接带回规则字段） */
  thresholdValue?: number | string;
  thresholdUnit?: string;
  durationMinutes?: number;
  calculationWindowMinutes?: number;
  evaluationMode?: string;
  metricCode?: string;
  metricName?: string;
  serviceCode?: string;
  serviceName?: string;
  alertLevel?: AlarmLevelEnum | string;
  /** 正式触发时的指标值 */
  triggerValue?: number | string;
  /** 告警状态：FIRING / RECOVERED / CLOSED（详情） */
  alertStatus?: string;
  /**
   * 通知汇总状态
   * 列表文档为 string，详情为 integer，取值 0~5
   */
  notifyStatus?: string | number;
  /** 通知状态文案（导出/展示） */
  notifyStatusDesc?: string;
  notifyCount?: number;
  alertMessage?: string;
  createTime?: string;
  /** 通知列表（详情） */
  notifyList?: AlarmRecordNotifyVo[];
}

/** 列表分页数据 */
export interface AlarmRecordListResult {
  rows: AlarmRecordVo[];
  total: number;
}
