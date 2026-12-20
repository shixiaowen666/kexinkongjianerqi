/**
 * 标题：      api/logManage/alarm/overview/types.ts
 * 功能：      告警总览 类型定义
 * 说明：      基础支撑平台-日志管理-日志告警-告警总览（对齐 /alert/record/statistics/*）
 * 当前版本：  1.1
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充概览与图表查询类型
 *   -  2026-08-14：联调对齐 beginTime/endTime 与统计 VO 字段
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 告警总览时间查询参数（GET /alert/record/statistics/*） */
export interface AlarmOverviewQuery {
  /** 统计开始时间（包含）YYYY-MM-DD HH:mm:ss */
  beginTime: string;
  /** 统计结束时间（不包含）YYYY-MM-DD HH:mm:ss */
  endTime: string;
}

/** 告警级别分布项 */
export interface AlarmLevelStatVo {
  alertLevel?: string;
  count?: number;
}

/** 告警概览汇总（AlertStatisticsSummaryVo） */
export interface AlarmOverviewVo {
  totalCount?: number;
  /** 各级别数量（含 P0/P1/P2） */
  levels?: AlarmLevelStatVo[];
}

/** 告警趋势点（AlertTrendStatisticsVo，字段名 month，值为日期/月份） */
export interface AlarmTrendPointVo {
  month?: string;
  count?: number;
}

/** 告警来源统计（AlertSourceStatisticsVo） */
export interface AlarmSourceStatVo {
  serviceCode?: string;
  count?: number;
}

/** 监控指标告警统计（AlertMetricStatisticsVo） */
export interface AlarmMetricStatVo {
  metricCode?: string;
  count?: number;
}
