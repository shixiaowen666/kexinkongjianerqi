/**
 * 标题：      api/trustspace/task/index.ts
 * 功能：      任务协同接口（list / my / {id} / logs / create / assign / transfer / accept / deliver / acceptance / reject / overdueScan）
 * 说明：      路由前缀 /trustspace/task/**，与 TsTaskController 一致；数组查询参数转逗号分隔。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-12
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsTaskActionBo, TsTaskBo, TsTaskLogVo, TsTaskOverdueScanVo, TsTaskQuery, TsTaskVo } from './types';

const BASE = '/trustspace/task';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

/** 运营侧列表（空间内） */
export const listTask = (query: TsTaskQuery): AxiosPromise<TsTaskVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });

/** 伙伴侧：我的任务 */
export const listMyTask = (query: TsTaskQuery): AxiosPromise<TsTaskVo[]> => request({ url: `${BASE}/my`, method: 'get', params: normalize(query) });

export const getTask = (taskId: number | string): AxiosPromise<TsTaskVo> => request({ url: `${BASE}/${taskId}`, method: 'get' });

export const listTaskLogs = (taskId: number | string): AxiosPromise<TsTaskLogVo[]> => request({ url: `${BASE}/${taskId}/logs`, method: 'get' });

export const createTask = (data: TsTaskBo): AxiosPromise<number> => request({ url: `${BASE}/create`, method: 'post', data });

export const assignTask = (data: TsTaskActionBo): AxiosPromise<void> => request({ url: `${BASE}/assign`, method: 'post', data });

export const transferTask = (data: TsTaskActionBo): AxiosPromise<void> => request({ url: `${BASE}/transfer`, method: 'post', data });

export const acceptTask = (data: TsTaskActionBo): AxiosPromise<void> => request({ url: `${BASE}/accept`, method: 'post', data });

/** 上传交付物（版本累加）并提交验收 */
/** Q-7：受理人填报进度 POST /progress */
export const progressTask = (data: TsTaskActionBo): AxiosPromise<void> => request({ url: `${BASE}/progress`, method: 'post', data });

export const deliverTask = (data: TsTaskActionBo): AxiosPromise<void> => request({ url: `${BASE}/deliver`, method: 'post', data });

export const acceptanceTask = (data: TsTaskActionBo): AxiosPromise<void> => request({ url: `${BASE}/acceptance`, method: 'post', data });

export const rejectTask = (data: TsTaskActionBo): AxiosPromise<void> => request({ url: `${BASE}/reject`, method: 'post', data });

/** 逾期扫描（手动触发；定时任务每日 09:00 同逻辑，同日幂等） */
export const overdueScanTask = (): AxiosPromise<TsTaskOverdueScanVo> => request({ url: `${BASE}/overdueScan`, method: 'post' });
