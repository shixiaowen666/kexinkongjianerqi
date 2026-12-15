import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { DataPropertyOssFileJsonItem } from '@/api/dataProperty/oss';

const BASE_URL = '/data-trade/helpCenter';

export interface HelpCenterListQuery {
  pageSize: number;
  pageNum: number;
  centerTitle?: string;
  sort?: number;
  status?: string;
}

/** 帮助中心列表项（后端 DataPropertyHelpCenterVo） */
export interface DataPropertyHelpCenterVo {
  centerId?: string | number;
  centerTitle?: string;
  /** 文件回显列表（上传结果结构） */
  fileJson?: DataPropertyOssFileJsonItem[];
  /** @deprecated 兼容旧字段，优先使用 fileJson */
  fileUrl?: string;
  /** @deprecated 兼容旧字段，优先使用 fileJson[].ossId */
  ossId?: string;
  sort?: number;
  status?: string;
  updateTime?: string;
}

/** 帮助中心列表响应 */
export interface HelpCenterListResult {
  total?: number;
  rows?: DataPropertyHelpCenterVo[];
  code?: number;
  msg?: string;
}

/** 新增帮助中心文档 */
export interface HelpCenterFormPayload {
  centerTitle: string;
  /** OSS 文件 ID，上传接口返回的 ossId */
  ossId: string;
  sort?: number;
  status: string;
}

/** 修改帮助中心文档 */
export interface HelpCenterUpdatePayload extends HelpCenterFormPayload {
  centerId: string | number;
}

/** 删除帮助中心文档 */
export interface HelpCenterDeletePayload {
  centerIds: Array<string | number>;
}

/** 启用或禁用帮助中心文档 */
export interface HelpCenterChangeStatusPayload {
  centerId: string | number;
  status: string;
}

/**
 * 查询帮助中心文档列表
 */
export const listHelpCenter = (data: HelpCenterListQuery): AxiosPromise<HelpCenterListResult> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'post',
    data
  });
};

/**
 * 查询帮助中心文档详情
 */
export const getHelpCenterDetail = (id: string | number): AxiosPromise<any> => {
  return request({
    url: `${BASE_URL}/${id}`,
    method: 'get'
  });
};

/**
 * 新增帮助中心文档
 */
export const addHelpCenterDoc = (data: HelpCenterFormPayload) => {
  return request({
    url: `${BASE_URL}/addDataPropertyHelpCenter`,
    method: 'post',
    data
  });
};

/**
 * 修改帮助中心文档
 */
export const updateHelpCenterDoc = (data: HelpCenterUpdatePayload) => {
  return request({
    url: `${BASE_URL}/updateDataPropertyHelpCenter`,
    method: 'post',
    data
  });
};

/**
 * 删除帮助中心文档（逻辑删除）
 */
export const deleteHelpCenterDoc = (centerIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(centerIds) ? centerIds : [centerIds];
  return request({
    url: `${BASE_URL}/deleteDataPropertyHelpCenter`,
    method: 'post',
    data: { centerIds: ids } satisfies HelpCenterDeletePayload
  });
};

/**
 * 启用或禁用帮助中心文档
 */
export const changeHelpCenterStatus = (data: HelpCenterChangeStatusPayload) => {
  return request({
    url: `${BASE_URL}/changeStatus`,
    method: 'post',
    data
  });
};
