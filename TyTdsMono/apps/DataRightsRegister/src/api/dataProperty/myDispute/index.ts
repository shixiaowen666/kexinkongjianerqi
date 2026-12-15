import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { DataPropertyOssFileJsonItem } from '@/api/dataProperty/oss';

const BASE_URL = '/data-trade/dataPropertyObjection';

/** 我的异议列表 - 请求参数 */
export interface MyObjectionListQuery {
  dataName?: string;
  registrationType?: string;
  objectionStatus?: string;
  startTime?: string;
  endTime?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 异议详情 / 列表行 / 编辑回显（DataPropertyObjection） */
export interface DataPropertyObjectionVo {
  objectionId?: number | string;
  /** 公示 ID */
  publicityId?: number | string;
  /** 产权 ID */
  propertyId?: number | string;
  /** 业务版本号（乐观锁） */
  version?: number;
  /** 登记单位 */
  applicantName?: string;
  dataName?: string;
  registrationType?: string;
  registrationTypeText?: string;
  /** 证明文件访问地址（展示用，兼容旧字段） */
  fileUrl?: string;
  /** 证明文件 OSS ID（兼容旧字段） */
  ossId?: string;
  /** 证明文件回显列表 */
  fileJson?: DataPropertyOssFileJsonItem[];
  /** 异议说明 */
  objectionText?: string;
  /** 异议人账号昵称，展示优先于手填姓名 */
  nickName?: string;
  /** 异议人姓名 */
  objectionName?: string;
  /** 异议人联系电话 */
  objectionPhone?: string;
  /** 异议状态：0待处理 1已审定(无效) 2已审定(有效) */
  objectionStatus?: string;
  objectionStatusText?: string;
  /** 审定说明 */
  handleText?: string;
  /** 逻辑删除：0正常 1已删除 */
  delFlag?: string;
  createDept?: number | string;
  createBy?: number | string;
  createTime?: string;
  updateBy?: number | string;
  updateTime?: string;
}

/** 编辑页面查询 / 详情 - 请求参数 */
export interface ObjectionInfoQuery {
  objectionId: number | string;
}

export interface ObjectionInfoResult {
  code?: number;
  msg?: string;
  data?: DataPropertyObjectionVo;
}

/** 分页列表响应 */
export interface MyObjectionListResult {
  total?: number;
  rows?: DataPropertyObjectionVo[];
  code?: number;
  msg?: string;
}

/** 新增异议 - 请求参数 */
export interface AddObjectionPayload {
  /** 公示 ID（data_property_publicity） */
  publicityId: number | string;
  /** 产权 ID（data_property） */
  propertyId: number | string;
  /** 证明材料 OSS ID */
  ossId?: string;
  /** 异议说明 */
  objectionText: string;
  /** 异议人姓名 */
  objectionName: string;
  /** 异议人联系电话 */
  objectionPhone: string;
}

/** 编辑异议 - 请求参数 */
export interface EditObjectionPayload {
  objectionId: number | string;
  objectionText: string;
  objectionName: string;
  objectionPhone: string;
  ossId?: string;
}

/** 删除异议 - 请求参数 */
export interface DeleteObjectionPayload {
  objectionId: number | string;
}

/**
 * 我的异议分页查询
 */
export const listMyObjection = (data: MyObjectionListQuery): AxiosPromise<MyObjectionListResult> => {
  return request({
    url: `${BASE_URL}/mineList`,
    method: 'post',
    data
  });
};

/**
 * 新增数据产权异议（公示大厅提异议）
 */
export const addDataPropertyObjection = (data: AddObjectionPayload) => {
  return request({
    url: `${BASE_URL}/add`,
    method: 'post',
    data
  });
};

/**
 * 编辑更新数据产权异议
 */
export const editDataPropertyObjection = (data: EditObjectionPayload) => {
  return request({
    url: `${BASE_URL}/edit`,
    method: 'post',
    data
  });
};

/**
 * 删除数据产权异议
 */
export const deleteDataPropertyObjection = (data: DeleteObjectionPayload) => {
  return request({
    url: `${BASE_URL}/delete`,
    method: 'post',
    data
  });
};

/**
 * 编辑页面查询（编辑回显）
 */
export const getDataPropertyObjectionInfo = (data: ObjectionInfoQuery): AxiosPromise<ObjectionInfoResult> => {
  return request({
    url: `${BASE_URL}/editInfo`,
    method: 'post',
    data
  });
};

/**
 * 查看异议详情
 */
export const getDataPropertyObjectionDetail = (data: ObjectionInfoQuery): AxiosPromise<ObjectionInfoResult> => {
  return request({
    url: `${BASE_URL}/getInfo`,
    method: 'post',
    data
  });
};

/** 批量 / 单条处理异议 - 请求参数 */
export interface BatchHandleObjectionPayload {
  /** 异议 ID 列表（单条处理时传一个） */
  objectionIds: Array<number | string>;
  /** 异议状态：1已审定(无效) 2已审定(有效) */
  objectionStatus: '1' | '2';
  /** 审定说明 */
  handleText?: string;
}

/**
 * 批量处理数据产权异议（单条处理传一个 objectionId）
 */
export const batchHandleDataPropertyObjection = (data: BatchHandleObjectionPayload) => {
  return request({
    url: `${BASE_URL}/batchHandle`,
    method: 'post',
    data
  });
};
