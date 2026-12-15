/**
 * 标题：      api/trustspace/portalConfig/index.ts
 * 功能：      子空间门户配置接口（/trustspace/space/portal/{spaceId} GET / PUT / publish），与 06-接口契约总表一致
 * 当前版本：   2.0
 * 创建信息：   AI研发（W1） 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsPortalConfigBo, TsPortalConfigVo } from './types';

const BASE = '/trustspace/space/portal';

export const getPortalConfig = (spaceId: number | string): AxiosPromise<TsPortalConfigVo> => request({ url: `${BASE}/${spaceId}`, method: 'get' });
export const savePortalConfig = (spaceId: number | string, data: TsPortalConfigBo): AxiosPromise<void> => request({ url: `${BASE}/${spaceId}`, method: 'put', data });
export const publishPortalConfig = (spaceId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${spaceId}/publish`, method: 'put' });
