import request from '@/utils/request';
import { AxiosPromise } from 'axios';

const BASE_URL = '/data-trade/dataProperty/publicManage';
const PUBLICITY_BASE_URL = '/data-trade/dataPropertyPublicity';

/** 公示管理列表 - 请求参数 */
export interface PublicityListQuery {
  dataName?: string;
  propertyNo?: string;
  registrationType?: string;
  applicantName?: string;
  propertyStatus?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 公示列表行（后端 PropertyPublicityPageVo） */
export interface PublicityListVo {
  /** 数据资产主键 ID */
  propertyId?: number | string;
  /** 申请编号 */
  propertyNo?: string;
  /** 数据名称 */
  dataName?: string;
  /** 登记类型编码：0首次 1转让 2变更 3续期 4注销 */
  registrationType?: string;
  /** 登记类型中文 */
  registrationTypeText?: string;
  /** 申请人名称 */
  applicantName?: string;
  /** 状态编码：0待审批 1公示中 2异议处理中 3已撤回 4已注销 5已领证 6已驳回 7已过期 8其他 */
  propertyStatus?: string;
  /** 状态中文 */
  propertyStatusText?: string;
  /** 异议数 */
  objectionNums?: number;
  /** 待处理数 */
  pendingNums?: number;
}

/** 分页列表响应 */
export interface PublicityListResult {
  total?: number;
  rows?: PublicityListVo[];
  code?: number;
  msg?: string;
}

/**
 * 公示管理--公示查询列表
 */
export const listPublicityManage = (data: PublicityListQuery): AxiosPromise<PublicityListResult> => {
  return request({
    url: `${PUBLICITY_BASE_URL}/publicityList`,
    method: 'post',
    data
  });
};

/** 公示详情查询 - 请求参数 */
export interface PublicityDetailQuery {
  propertyId: number | string;
}

/** 公示详情（后端 PropertyPublicityDetailVo） */
export interface PublicityDetailVo {
  propertyId?: number | string;
  propertyNo?: string;
  dataName?: string;
  /** 登记类型编码：0首次 1转让 2变更 3续期 4注销 */
  registrationType?: string;
  /** 登记类型中文 */
  registrationTypeText?: string;
  /** 申请人名称 */
  applicantName?: string;
  /** 状态编码 */
  propertyStatus?: string;
  /** 状态中文 */
  propertyStatusText?: string;
  /** 公示开始时间 */
  startTime?: string;
  /** 公示结束时间 */
  endTime?: string;
  objectionNums?: number;
  pendingNums?: number;
}

/** 公示详情响应 */
export interface PublicityDetailResult {
  code?: number;
  msg?: string;
  data?: PublicityDetailVo;
}

/**
 * 公示管理--公示详情查询
 */
export const getPublicityDetail = (data: PublicityDetailQuery): AxiosPromise<PublicityDetailResult> => {
  return request({
    url: `${PUBLICITY_BASE_URL}/publicityDetail`,
    method: 'post',
    data
  });
};

const OBJECTION_BASE_URL = '/data-trade/dataPropertyObjection';

/** 公示管理异议分页查询 - 请求参数 */
export interface PublicityObjectionListQuery {
  /** 产权 ID（文档字段名 propertyId） */
  propertyId: number | string;
  /** 异议状态：0待处理 1已审定(无效) 2已审定(有效)；不传则查全部 */
  objectionStatus?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 公示管理异议分页行（PublicityObjectionPageVo） */
export interface PublicityObjectionPageVo {
  propertyId?: number | string;
  publicityId?: number | string;
  /** 异议人账号昵称，列表优先展示 */
  nickName?: string;
  /** 异议人姓名（手填，昵称缺失时回退） */
  objectionName?: string;
  objectionPhone?: string;
  /** 异议状态：0待处理 1已审定(无效) 2已审定(有效) */
  objectionStatus?: string;
  objectionStatusText?: string;
  /** 异议说明 */
  objectionText?: string;
  /** 审定说明 */
  handleText?: string;
  objectionId?: number | string;
  createTime?: string;
}

/** 异议说明，取 publicityList 的 objectionText */
export const formatObjectionDesc = (row?: Pick<PublicityObjectionPageVo, 'objectionText'>) => {
  const text = row?.objectionText?.trim();
  return text || '无';
};

/** 公示管理异议分页响应 */
export interface PublicityObjectionListResult {
  total?: number;
  rows?: PublicityObjectionPageVo[];
  code?: number;
  msg?: string;
}

/**
 * 公示管理--异议详情分页查询
 */
export const listPublicityObjection = (data: PublicityObjectionListQuery): AxiosPromise<PublicityObjectionListResult> => {
  return request({
    url: `${OBJECTION_BASE_URL}/publicityList`,
    method: 'post',
    data
  });
};

/**
 * 查询公示管理列表（旧接口，保留兼容）
 * @param query 查询条件，后端字段未确定前暂用宽松结构
 */
export const listPublicManage = (query?: Record<string, any>): AxiosPromise<any[]> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'get',
    params: query
  });
};

/**
 * 查询公示管理详情（旧接口，保留兼容）
 * @param id 公示记录主键
 */
export const getPublicManageDetail = (id: string | number): AxiosPromise<any> => {
  return request({
    url: `${BASE_URL}/${id}`,
    method: 'get'
  });
};

/**
 * 查询公示异议记录列表
 * @param id 公示记录主键
 * @param query 分页参数
 */
export const listPublicObjections = (id: string | number, query?: Record<string, any>): AxiosPromise<any[]> => {
  return request({
    url: `${BASE_URL}/${id}/objections`,
    method: 'get',
    params: query
  });
};

/**
 * 批量处理公示异议
 * @param id 公示记录主键
 * @param data 批量处理参数
 */
export const batchProcessPublicObjections = (id: string | number, data: Record<string, any>) => {
  return request({
    url: `${BASE_URL}/${id}/objections/batch`,
    method: 'put',
    data
  });
};

/** 提前结束公示 - 请求参数 */
export interface EndPublicityEarlyQuery {
  /** 数据资产主键 ID */
  propertyId: number | string;
}

/**
 * 公示管理--提前结束公示
 * 无异议或异议均为无效时：公示结束 → 已颁证 → 生成证书；存在「已审定(有效)」异议时后端报错
 */
export const endPublicityEarly = (data: EndPublicityEarlyQuery) => {
  return request({
    url: `${PUBLICITY_BASE_URL}/endPublicityEarly`,
    method: 'post',
    data
  });
};
