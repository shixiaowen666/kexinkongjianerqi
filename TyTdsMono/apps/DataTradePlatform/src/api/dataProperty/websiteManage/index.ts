import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type {
  BannerSavePayload,
  BannerStatusPayload,
  BannerVO,
  WebsiteAgreementSavePayload,
  WebsiteAgreementStatusPayload,
  WebsiteAgreementVO,
  WebsiteContactInfoVO,
  WebsiteFeeAccountVO
} from './types';

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 查询指定场景下的 Banner 列表
 */
export const listWebsiteBanners = (params: any): AxiosPromise<BannerVO[]> =>
  request({ url: 'data-trade/dataTradeWebsite/banners', method: 'get', params });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 新增编辑 Banner
 */
export const addWebsiteBanner = (data: BannerSavePayload): AxiosPromise<void> =>
  request({ url: 'data-trade/dataTradeWebsite/banners/save', method: 'post', data });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 删除 Banner
 */
export const delWebsiteBanner = (id: string): AxiosPromise<void> => request({ url: `data-trade/dataTradeWebsite/banners/${id}`, method: 'put' });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 修改 Banner 启用状态
 */
export const changeWebsiteBannerStatus = (data: BannerStatusPayload): AxiosPromise<void> =>
  request({ url: `data-trade/dataTradeWebsite/banners/changeStatus`, method: 'post', data });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 查询门户底部信息
 */
export const getWebsiteContactInfo = (): Promise<{ code: number; msg?: string; data?: WebsiteContactInfoVO }> =>
  request({ url: 'data-trade/dataTradeWebsite/portal-info', method: 'get' });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 保存门户底部信息
 */
export const saveWebsiteContactInfo = (data: WebsiteContactInfoVO): AxiosPromise<void> =>
  request({ url: 'data-trade/dataTradeWebsite/portal-info', method: 'post', data });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 查询服务费与收款账户配置
 */
export const getWebsiteFeeAccount = (): Promise<{ code: number; msg?: string; data?: WebsiteFeeAccountVO }> =>
  request({ url: 'data-trade/dataTradeWebsite/service-fee', method: 'get' });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 保存服务费与收款账户配置
 */
export const saveWebsiteFeeAccount = (data: WebsiteFeeAccountVO): AxiosPromise<void> =>
  request({
    url: 'data-trade/dataTradeWebsite/service-fee',
    method: 'post',
    data
  });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 查询协议文件
 */
export const getWebsiteAgreement = (): AxiosPromise<WebsiteAgreementVO[]> =>
  request({
    url: 'data-trade/dataTradeWebsite/agreements',
    method: 'get'
  });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 新增或编辑协议文件
 */
export const updateWebsiteAgreement = (data: WebsiteAgreementSavePayload): AxiosPromise<void> =>
  request({
    url: 'data-trade/dataTradeWebsite/agreements/save',
    method: 'post',
    data
  });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 启用或停用协议文件
 */
export const updateWebsiteAgreementStatus = (data: WebsiteAgreementStatusPayload): AxiosPromise<void> =>
  request({
    url: 'data-trade/dataTradeWebsite/agreements/changeStatus',
    method: 'post',
    data
  });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 查询业务模板文件（可按启用状态 status 与模板类型 configFileType 过滤）
 */
export const getBusinessTemplate = (params?: { status?: 0 | 1; configFileType?: number }): AxiosPromise<any> =>
  request({
    url: 'data-trade/dataTradeWebsite/templates',
    method: 'get',
    params
  });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 新增或编辑业务模板文件
 */
export const saveBusinessTemplate = (data: WebsiteAgreementSavePayload): AxiosPromise<any> =>
  request({
    url: 'data-trade/dataTradeWebsite/templates/save',
    method: 'post',
    data
  });

/**
 * @date 2026-09-21
 * @author 黄斌斌
 * 接口描述 启用或停用业务模板文件
 */
export const updateBusinessTemplateStatus = (data: WebsiteAgreementStatusPayload): AxiosPromise<any> =>
  request({
    url: 'data-trade/dataTradeWebsite/templates/changeStatus',
    method: 'post',
    data
  });
