/**
 * 标题：      api/logManage/query/index.ts
 * 功能：      日志查询 接口
 * 说明：      基础支撑平台-日志管理-日志查询（网关前缀 /data-trade）
 * 当前版本：  1.3
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充列表/详情/导出 mock 方法
 *   -  2026-08-11：详情 mock 按操作/访问/安全类型补齐字段
 *   -  2026-08-13：联调替换为真实接口
 *   -  2026-08-13：补齐 /basic-support 服务前缀
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { LogQueryListResult, LogQueryParams, LogQueryVo } from './types';

export * from './types';

const BASE_URL = '/data-trade/operLog';

/**
 * 分页查询日志列表
 * 接口路径：GET /data-trade/operLog/list
 */
export const listLogQuery = (query: LogQueryParams): AxiosPromise<LogQueryListResult> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取日志详情
 * 接口路径：GET /data-trade/operLog/info/{id}
 */
export const getLogQuery = (logId: string | number): AxiosPromise<LogQueryVo> => {
  return request({
    url: `${BASE_URL}/info/${logId}`,
    method: 'get'
  });
};

/**
 * 导出日志查询列表（配合 proxy.download 使用）
 * 接口路径：POST /data-trade/operLog/export
 */
export const OPER_LOG_EXPORT_URL = 'data-trade/operLog/export';
