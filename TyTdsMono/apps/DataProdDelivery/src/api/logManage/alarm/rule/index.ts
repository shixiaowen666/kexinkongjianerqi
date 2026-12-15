/**
 * 标题：      api/logManage/alarm/rule/index.ts
 * 功能：      告警规则 接口
 * 说明：      基础支撑平台-日志管理-日志告警-告警规则（/trustspace-server-data-delivery/alert/rule）
 * 当前版本：  1.2
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充列表/详情/增删改/启停 mock 方法
 *   -  2026-08-11：通知多选、重复通知间隔、指标单位联动
 *   -  2026-08-13：联调替换为真实接口
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { AlarmRuleBo, AlarmRuleListResult, AlarmRuleQuery, AlarmRuleVo } from './types';

export * from './types';

const BASE_URL = '/trustspace-server-data-delivery/alert/rule';

/**
 * 分页查询告警规则列表
 * 接口路径：GET /trustspace-server-data-delivery/alert/rule/list
 */
export const listAlarmRule = (query: AlarmRuleQuery): AxiosPromise<{ data: AlarmRuleListResult }> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取告警规则详情
 * 接口路径：GET /trustspace-server-data-delivery/alert/rule/{ruleId}
 */
export const getAlarmRule = (ruleId: string | number): AxiosPromise<{ data: AlarmRuleVo }> => {
  return request({
    url: `${BASE_URL}/${ruleId}`,
    method: 'get'
  });
};

/**
 * 新增告警规则
 * 接口路径：POST /trustspace-server-data-delivery/alert/rule
 */
export const addAlarmRule = (data: AlarmRuleBo) => {
  return request({
    url: BASE_URL,
    method: 'post',
    data
  });
};

/**
 * 修改告警规则
 * 接口路径：PUT /trustspace-server-data-delivery/alert/rule
 */
export const updateAlarmRule = (data: AlarmRuleBo) => {
  return request({
    url: BASE_URL,
    method: 'put',
    data
  });
};

/**
 * 删除告警规则
 * 接口路径：DELETE /trustspace-server-data-delivery/alert/rule/{ruleIds}
 */
export const deleteAlarmRule = (ruleIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(ruleIds) ? ruleIds.join(',') : ruleIds;
  return request({
    url: `${BASE_URL}/${ids}`,
    method: 'put'
  });
};

/**
 * 启用告警规则
 * 接口路径：PUT /trustspace-server-data-delivery/alert/rule/{ruleId}/enable
 */
export const enableAlarmRule = (ruleId: string | number) => {
  return request({
    url: `${BASE_URL}/${ruleId}/enable`,
    method: 'put'
  });
};

/**
 * 停用告警规则
 * 接口路径：PUT /trustspace-server-data-delivery/alert/rule/{ruleId}/disable
 */
export const disableAlarmRule = (ruleId: string | number) => {
  return request({
    url: `${BASE_URL}/${ruleId}/disable`,
    method: 'put'
  });
};
