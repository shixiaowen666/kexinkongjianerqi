/**
 * 标题：      api/trustspace/report/index.ts
 * 功能：      报告中心接口（P24）
 * 说明：      路由前缀 /trustspace/report/**，与 TsReportTaskController / TsReportController 一致；
 *             下载文件端点 /{id}/file?token= 为免登录直链，前端用 window.open(baseURL + url)。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W7) 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsReportDownloadVo, TsReportSectionVo, TsReportTaskBo, TsReportTaskQuery, TsReportTaskVo, TsReportTemplateVo, TsReportVo } from './types';

const BASE = '/trustspace/report';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

export const listReportTemplates = (): AxiosPromise<TsReportTemplateVo[]> => request({ url: `${BASE}/templates`, method: 'get' });

export const listReportTask = (query: TsReportTaskQuery): AxiosPromise<TsReportTaskVo[]> =>
  request({ url: `${BASE}/task/list`, method: 'get', params: normalize(query) });

/** 进度轮询用：silent 避免网络抖动弹错 */
export const getReportTask = (taskId: number | string, silent = false): AxiosPromise<TsReportTaskVo> =>
  request({ url: `${BASE}/task/${taskId}`, method: 'get', headers: silent ? { silent: 'true' } : undefined });

export const createReportTask = (data: TsReportTaskBo): AxiosPromise<number | string> => request({ url: `${BASE}/task/create`, method: 'post', data });

export const retryReportTask = (taskId: number | string): AxiosPromise<void> => request({ url: `${BASE}/task/${taskId}/retry`, method: 'post' });

export const cancelReportTask = (taskId: number | string): AxiosPromise<void> => request({ url: `${BASE}/task/${taskId}/cancel`, method: 'post' });

/** 删除任务（仅管理员；生成中不可删；级联删除报告与文件） */
export const removeReportTask = (taskId: number | string): AxiosPromise<void> => request({ url: `${BASE}/task/${taskId}`, method: 'delete' });

export const getReport = (reportId: number | string): AxiosPromise<TsReportVo> => request({ url: `${BASE}/${reportId}`, method: 'get' });

export const listReportSections = (reportId: number | string): AxiosPromise<TsReportSectionVo[]> =>
  request({ url: `${BASE}/${reportId}/sections`, method: 'get' });

export const getReportDownloadUrl = (reportId: number | string): AxiosPromise<TsReportDownloadVo> =>
  request({ url: `${BASE}/${reportId}/downloadUrl`, method: 'get' });

/** 拼出可直接打开的下载地址（经 vite proxy / Nginx 的 API 前缀） */
export const absoluteReportFileUrl = (relative: string, inline = false) =>
  `${import.meta.env.VITE_APP_BASE_API}${relative}${inline ? '&inline=true' : ''}`;
