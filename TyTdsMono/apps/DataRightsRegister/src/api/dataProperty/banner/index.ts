import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { DataPropertyOssFileJsonItem } from '@/api/dataProperty/oss';

const BASE_URL = '/data-trade/banner';

export interface BannerListQuery {
  pageSize: number;
  pageNum: number;
  bannerTitle?: string;
  sort?: number;
  status?: string;
}

/** Banner 列表项（后端 DataPropertyBannerVo） */
export interface DataPropertyBannerVo {
  bannerId?: string | number;
  bannertTitle?: string;
  /** 图片回显列表 */
  fileJson?: DataPropertyOssFileJsonItem[];
  /** @deprecated 兼容旧字段，优先使用 fileJson */
  logoUrl?: string;
  /** @deprecated 兼容旧字段，优先使用 fileJson[].ossId */
  ossId?: string;
  jumpLink?: string;
  sort?: number;
  status?: string;
}

/** Banner 列表响应 */
export interface BannerListResult {
  total?: number;
  rows?: DataPropertyBannerVo[];
  code?: number;
  msg?: string;
}

/** 新增 Banner */
export interface BannerFormPayload {
  bannertTitle: string;
  ossId: string;
  jumpLink: string;
  sort?: number;
  status: string;
}

/** 修改 Banner */
export interface BannerUpdatePayload extends BannerFormPayload {
  bannerId: string | number;
}

/** 删除 Banner */
export interface BannerDeletePayload {
  bannerIds: Array<string | number>;
}

/** 启用或禁用 Banner */
export interface BannerChangeStatusPayload {
  bannerId: string | number;
  status: string;
}

/**
 * 查询 Banner 列表
 */
export const listBanner = (data: BannerListQuery): AxiosPromise<BannerListResult> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'post',
    data
  });
};

/**
 * 新增 Banner
 */
export const addBanner = (data: BannerFormPayload) => {
  return request({
    url: `${BASE_URL}/addDataPropertyBanner`,
    method: 'post',
    data
  });
};

/**
 * 修改 Banner
 */
export const updateBanner = (data: BannerUpdatePayload) => {
  return request({
    url: `${BASE_URL}/updateDataPropertyBanner`,
    method: 'post',
    data
  });
};

/**
 * 删除 Banner（逻辑删除）
 */
export const deleteBanner = (bannerIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(bannerIds) ? bannerIds : [bannerIds];
  return request({
    url: `${BASE_URL}/deleteDataPropertyBanner`,
    method: 'post',
    data: { bannerIds: ids } satisfies BannerDeletePayload
  });
};

/**
 * 启用或禁用 Banner
 */
export const changeBannerStatus = (data: BannerChangeStatusPayload) => {
  return request({
    url: `${BASE_URL}/changeStatus`,
    method: 'post',
    data
  });
};
