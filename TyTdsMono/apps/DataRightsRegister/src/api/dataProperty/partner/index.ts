import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { DataPropertyOssFileJsonItem } from '@/api/dataProperty/oss';

const BASE_URL = '/data-trade/partner';

export interface PartnerListQuery {
  pageSize: number;
  pageNum: number;
  parterTitle?: string;
  status?: string;
}

/** 合作伙伴列表项（后端 DataPropertyPartnerVo） */
export interface DataPropertyPartnerVo {
  parterId?: string | number;
  parterTitle?: string;
  /** Logo 回显列表 */
  fileJson?: DataPropertyOssFileJsonItem[];
  /** @deprecated 兼容旧字段，优先使用 fileJson */
  logoUrl?: string;
  /** @deprecated 兼容旧字段，优先使用 fileJson[].ossId */
  ossId?: string;
  jumpLink?: string;
  sort?: number;
  status?: string;
}

/** 合作伙伴列表响应 */
export interface PartnerListResult {
  total?: number;
  rows?: DataPropertyPartnerVo[];
  code?: number;
  msg?: string;
}

/** 新增合作伙伴 */
export interface PartnerFormPayload {
  parterTitle: string;
  ossId: string;
  jumpLink: string;
  sort?: number;
  status: string;
}

/** 修改合作伙伴 */
export interface PartnerUpdatePayload extends PartnerFormPayload {
  parterId: string | number;
}

/** 删除合作伙伴 */
export interface PartnerDeletePayload {
  parterIds: Array<string | number>;
}

/** 启用或禁用合作伙伴 */
export interface PartnerChangeStatusPayload {
  parterId: string | number;
  status: string;
}

/**
 * 查询合作伙伴列表
 */
export const listPartner = (data: PartnerListQuery): AxiosPromise<PartnerListResult> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'post',
    data
  });
};

/**
 * 新增合作伙伴
 */
export const addPartner = (data: PartnerFormPayload) => {
  return request({
    url: `${BASE_URL}/addDataPropertyPartner`,
    method: 'post',
    data
  });
};

/**
 * 修改合作伙伴
 */
export const updatePartner = (data: PartnerUpdatePayload) => {
  return request({
    url: `${BASE_URL}/updateDataPropertyPartner`,
    method: 'post',
    data
  });
};

/**
 * 删除合作伙伴（逻辑删除）
 */
export const deletePartner = (parterIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(parterIds) ? parterIds : [parterIds];
  return request({
    url: `${BASE_URL}/deleteDataPropertyPartner`,
    method: 'post',
    data: { parterIds: ids } satisfies PartnerDeletePayload
  });
};

/**
 * 启用或禁用合作伙伴
 */
export const changePartnerStatus = (data: PartnerChangeStatusPayload) => {
  return request({
    url: `${BASE_URL}/changeStatus`,
    method: 'post',
    data
  });
};
