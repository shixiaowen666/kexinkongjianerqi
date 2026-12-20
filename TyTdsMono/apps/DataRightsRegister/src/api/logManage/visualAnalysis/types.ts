/**
 * 标题：      api/logManage/visualAnalysis/types.ts
 * 功能：      日志可视化分析 类型定义
 * 说明：      基础支撑平台-日志管理-日志可视化分析（对齐 /operLog/*logStatistics）
 * 当前版本：  1.2
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充概览与图表查询类型
 *   -  2026-08-14：联调对齐统计接口字段
 *   -  2026-08-15：统计查询去掉 dateType，仅保留时间范围
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 可视化分析查询参数 */
export interface LogVisualAnalysisQuery {
  /** 开始时间 */
  startTime?: string;
  /** 结束时间 */
  endTime?: string;
  logType?: number | string;
  source?: string;
  agreementType?: number | string;
}

/** 日志数量统计（GET /operLog/logStatistics） */
export interface LogStatisticsVo {
  total?: number;
  system?: number;
  /** 访问日志 */
  visit?: number;
  operation?: number;
  security?: number;
  /** 审计日志（接口有返回才展示） */
  audit?: number;
}

/** 采集源统计（GET /operLog/source/logStatistics） */
export interface LogSourceStatisticsVo {
  /** 基础支撑平台 */
  basicSupport?: number;
  /** 数据交易平台 / 数据产权登记 */
  dataTransaction?: number;
  /** 数据产品交付平台 */
  productDelivery?: number;
}

/** 协议类型统计（GET /operLog/agreement/logStatistics） */
export interface LogAgreementStatisticsVo {
  api?: number | string;
  /** 文件监听 */
  monitoring?: number | string;
}

/** 趋势统计（GET /operLog/tendency/logStatistics） */
export interface LogTendencyStatisticsVo {
  /** 时间轴，可能为数组或 JSON 字符串 */
  xData?: string | string[];
  /** 数量，可能为数组或 JSON 字符串 */
  yData?: string | number[] | string[];
  /** 兼容 MapObject */
  xAxis?: string[];
  yAxis?: number[];
}
