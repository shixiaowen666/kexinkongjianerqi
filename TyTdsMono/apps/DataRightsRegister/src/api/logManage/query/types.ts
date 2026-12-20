/**
 * 标题：      api/logManage/query/types.ts
 * 功能：      日志查询 类型定义
 * 说明：      基础支撑平台-日志管理-日志查询（对齐 OpenAPI RemoteOperLogVo）
 * 当前版本：  1.2
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：按原型补充列表/详情类型
 *   -  2026-08-11：详情按类型补充操作/访问/安全字段
 *   -  2026-08-13：联调对齐 /operLog 接口字段
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 日志查询列表参数（对应 GET /operLog/list） */
export interface LogQueryParams {
  /** 关键字（操作内容） */
  content?: string;
  /** 日志类型 */
  logType?: number | string;
  /** 协议类型 */
  agreementType?: number | string;
  /** 来源系统 */
  source?: string;
  /** 操作人员 */
  operName?: string;
  /** 业务类型（0其它 1新增 2修改 3删除） */
  businessType?: number | string;
  /** 操作状态（0正常 1异常） */
  status?: number | string;
  /** 日期范围等扩展参数 */
  params?: Record<string, any>;
  pageNum: number;
  pageSize: number;
}

/** 日志查询列表项 / 详情（RemoteOperLogVo） */
export interface LogQueryVo {
  /** 日志主键 */
  operId?: string | number;
  /** 租户编号 */
  tenantId?: string;
  /** 模块标题 */
  title?: string;
  /** 业务类型（0其它 1新增 2修改 3删除） */
  businessType?: number;
  /** 方法名称 */
  method?: string;
  /** 请求方式 */
  requestMethod?: string;
  /** 操作类别（0其它 1后台用户 2手机端用户） */
  operatorType?: number;
  /** 操作人员 */
  operName?: string;
  /** 部门名称 */
  deptName?: string;
  /** 请求 URL */
  operUrl?: string;
  /** 主机地址 */
  operIp?: string;
  /** 操作地点 */
  operLocation?: string;
  /** 请求参数 */
  operParam?: string;
  /** 返回参数 */
  jsonResult?: string;
  /** 操作状态（0正常 1异常） */
  status?: number;
  /** 错误消息 */
  errorMsg?: string;
  /** 操作时间 */
  operTime?: string;
  /** 消耗时间（毫秒） */
  costTime?: number;
  /** 协议类型 */
  agreementType?: number;
  /** 来源系统 */
  source?: string;
  /** 操作内容 */
  content?: string;
  /** 日志类型 */
  logType?: number;
  /** 事件类型 */
  eventType?: number;
  /** 导出序号 */
  num?: number;
}

/** 列表接口返回 */
export interface LogQueryListResult {
  rows: LogQueryVo[];
  total: number;
  code?: number;
  msg?: string;
}
