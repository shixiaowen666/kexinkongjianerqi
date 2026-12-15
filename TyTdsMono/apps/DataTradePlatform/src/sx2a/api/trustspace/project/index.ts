/**
 * 标题：      api/trustspace/project/index.ts
 * 功能：      P14 项目管理接口（/trustspace/project/**，与 TsProjectController 一致）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import { normalizeQuery } from '../clue';
import type {
  TsProjectAcceptBo, TsProjectBo, TsProjectDeliverableBo, TsProjectMilestoneBo, TsProjectMinutesBo, TsProjectOverdueScanVo, TsProjectQuery, TsProjectRiskBo, TsProjectTerminateBo, TsProjectVo, TsProjectWeeklyBo
} from './types';

const BASE = '/trustspace/project';

export const listProject = (query: TsProjectQuery): AxiosPromise<TsProjectVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalizeQuery(query) });
export const getProject = (projectId: number | string): AxiosPromise<TsProjectVo> => request({ url: `${BASE}/${projectId}`, method: 'get' });
export const addProject = (data: TsProjectBo): AxiosPromise<number> => request({ url: `${BASE}/add`, method: 'post', data });
export const editProject = (data: TsProjectBo): AxiosPromise<void> => request({ url: `${BASE}/edit`, method: 'put', data });
export const saveMilestone = (data: TsProjectMilestoneBo): AxiosPromise<number> => request({ url: `${BASE}/milestone`, method: 'post', data });
export const removeMilestone = (projectId: number | string, milestoneId: number | string): AxiosPromise<void> =>
  request({ url: `${BASE}/${projectId}/milestone/${milestoneId}`, method: 'delete' });
export const sortMilestones = (projectId: number | string, milestoneIds: (number | string)[]): AxiosPromise<void> =>
  request({ url: `${BASE}/${projectId}/milestone/sort`, method: 'put', data: milestoneIds });
export const saveWeekly = (data: TsProjectWeeklyBo): AxiosPromise<number> => request({ url: `${BASE}/weekly`, method: 'post', data });
export const addMinutes = (data: TsProjectMinutesBo): AxiosPromise<number> => request({ url: `${BASE}/minutes`, method: 'post', data });
export const addDeliverable = (data: TsProjectDeliverableBo): AxiosPromise<number> => request({ url: `${BASE}/deliverable`, method: 'post', data });
export const removeDeliverable = (projectId: number | string, deliverableId: number | string): AxiosPromise<void> =>
  request({ url: `${BASE}/${projectId}/deliverable/${deliverableId}`, method: 'delete' });
export const markRisk = (data: TsProjectRiskBo): AxiosPromise<void> => request({ url: `${BASE}/risk`, method: 'post', data });
export const initiateAcceptance = (data: TsProjectAcceptBo): AxiosPromise<number> => request({ url: `${BASE}/acceptance/initiate`, method: 'post', data });
export const confirmAcceptance = (data: TsProjectAcceptBo): AxiosPromise<void> => request({ url: `${BASE}/acceptance/confirm`, method: 'post', data });
export const initiateClose = (data: TsProjectAcceptBo): AxiosPromise<number> => request({ url: `${BASE}/close`, method: 'post', data });
export const confirmClose = (data: TsProjectAcceptBo): AxiosPromise<void> => request({ url: `${BASE}/close/confirm`, method: 'post', data });
export const terminateProject = (data: TsProjectTerminateBo): AxiosPromise<void> => request({ url: `${BASE}/terminate`, method: 'post', data });
export const runOverdueJob = (): AxiosPromise<number> => request({ url: `${BASE}/job/overdue`, method: 'post' });

/** 超期扫描（手动触发；与每日 01:00 定时任务同逻辑，同日幂等） */
export const overdueScan = (): Promise<{ data: TsProjectOverdueScanVo }> => request({ url: `${BASE}/overdueScan`, method: 'post' });
