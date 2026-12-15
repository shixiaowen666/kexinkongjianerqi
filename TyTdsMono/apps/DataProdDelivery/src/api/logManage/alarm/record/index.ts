/**
 * 标题：      api/logManage/alarm/record/index.ts
 * 功能：      告警记录 接口
 * 说明：      基础支撑平台-日志管理-日志告警-告警记录（/trustspace-server-data-delivery/alert/record）
 * 当前版本：  1.3
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充列表/详情 mock 方法
 *   -  2026-08-11：详情 mock 补充通知方式/状态/明细；列表通知状态与重新通知
 *   -  2026-08-14：联调替换为真实接口（列表/详情/重试/导出）
 *   -  2026-08-14：类型对齐最新 RemoteAlertRecordVo / DetailVo
 *   -  2026-08-15：重发接口对齐 receiverIds / forceAll
 *   -  2026-08-15：补充失败渠道详情 GET .../failed-detail
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  AlarmRecordFailedDetailVo,
  AlarmRecordListResult,
  AlarmRecordQuery,
  AlarmRecordRetryBody,
  AlarmRecordVo
} from './types';

export * from './types';

const BASE_URL = '/trustspace-server-data-delivery/alert/record';

/**
 * 分页查询告警记录列表
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/list
 */
export const listAlarmRecord = (query: AlarmRecordQuery): AxiosPromise<{ data: AlarmRecordListResult }> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取告警记录详情
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/{recordId}
 */
export const getAlarmRecord = (recordId: string | number): AxiosPromise<{ data: AlarmRecordVo }> => {
  return request({
    url: `${BASE_URL}/${recordId}`,
    method: 'get'
  });
};

/**
 * 获取告警失败渠道详情
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/{recordId}/failed-detail
 */
export const getAlarmRecordFailedDetail = (
  recordId: string | number
): AxiosPromise<{ data: AlarmRecordFailedDetailVo }> => {
  return request({
    url: `${BASE_URL}/${recordId}/failed-detail`,
    method: 'get'
  });
};

/**
 * 手动重发告警通知
 * 接口路径：POST /trustspace-server-data-delivery/alert/record/{recordId}/retry
 */
export const retryAlarmRecord = (recordId: string | number, data: AlarmRecordRetryBody = {}) => {
  return request({
    url: `${BASE_URL}/${recordId}/retry`,
    method: 'post',
    data: {
      receiverIds: data.receiverIds ?? [],
      forceAll: data.forceAll ?? false
    }
  });
};

/**
 * 导出告警记录（配合 proxy.download 使用）
 * 接口路径：POST /trustspace-server-data-delivery/alert/record/export
 * 说明：Apifox「告警记录管理」含导出；当前 OAS 未同步 path，按约定路径联调
 */
export const ALERT_RECORD_EXPORT_URL = 'trustspace-server-data-delivery/alert/record/export';
