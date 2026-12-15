/**
 * 标题：      api/trustspace/workbench/index.ts
 * 功能：      两端工作台 + 通用待办接口
 * 说明：      /trustspace/workbench/space 自动携带 X-Space-Id（request.ts）；待办 count 用于顶栏角标，带 silent。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { EcoWorkbenchVo, SpaceWorkbenchVo, TsTodoVo, WorkbenchQuery } from './types';

export const getSpaceWorkbench = (params: WorkbenchQuery = {}): AxiosPromise<SpaceWorkbenchVo> =>
  request({ url: '/trustspace/workbench/space', method: 'get', params });

export const getEcoWorkbench = (params: WorkbenchQuery = {}): AxiosPromise<EcoWorkbenchVo> =>
  request({ url: '/trustspace/workbench/eco', method: 'get', params });

export const listMyTodos = (params: { endType?: 'SPACE' | 'ECO'; spaceId?: number | string; limit?: number } = {}): AxiosPromise<TsTodoVo[]> =>
  request({ url: '/trustspace/todo/list', method: 'get', params });

export const countMyTodos = (params: { endType?: 'SPACE' | 'ECO'; spaceId?: number | string } = {}): AxiosPromise<number> =>
  request({ url: '/trustspace/todo/count', method: 'get', params, headers: { silent: 'true' } });
