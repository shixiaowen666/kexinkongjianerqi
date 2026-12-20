/**
 * 标题：      certificate/index.ts
 * 功能：      数据产权证书相关接口（列表/统计/详情/门户核验/下载/扫码查询）
 * 说明：      网关前缀 /data-trade；扫码查询接口免登录，供扫码直达的白名单核验页使用
 * 当前版本：  1.3
 * 创建人：    黄斌斌
 * 创建信息：  Created by 黄斌斌 on 2026-06-25
 * 修改记录：
 * 修改人：        沈鑫
 *   -  2026-06-25：创建证书模块接口：分页列表 / 状态统计 / 详情 / 门户核验 / 下载证书 PDF
 *   -  2026-11-09：新增数据产权证书扫码查询 queryPropertyCertificateByNo 及 PropertyCertificateQueryVo
 *               （对齐 Apifox GET /public/propertyCertificate/queryByNo/{certificateNo}，网关路径 = /data-trade + 文档路径）；
 *               参考资源/产品证书扫码返回预留 certificateOssFile/certificateOssFileFileUrl 证书文件字段供页面 PDF 渲染；
 *               PropertyCertificateQueryVo 新增 propertyTransId（证书 PDF 下载入参），
 *               移除预留的 certificateOssFile/certificateOssFileFileUrl（扫码核验页改用 propertyTransId 下载）
 *   -  2026-11-11：新增 buildPropertyCertificateDownloadUrl：扫码核验页证书 PDF 改走免鉴权公共下载接口
 *               GET /data-trade/public/propertyCertificate/download/{certificateNo}
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';

const BASE_URL = '/data-trade/certificate';

/** 查询类型：0用户查询（只看自己的） 1管理员查询（看全部） */
export type CertificateQueryType = '0' | '1';

/** 状态：0有效 1已过期 2已注销 */
export type CertificateStatus = '0' | '1' | '2';

/** 分页查询证书列表 - 请求参数 */
export interface CertificateListQuery {
  /** 数据名称 */
  dataName?: string;
  /** 登记类型：0首次 1转让 2变更 3续期 4注销 */
  registrationType?: string;
  /** 申请人名称 */
  applicantName?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 证书开始时间起 */
  certStartTime?: string;
  /** 证书开始时间止 */
  certEndTime?: string;
  /** 查询类型：0用户查询 1管理员查询 */
  queryType: CertificateQueryType;
  /** 用户ID（内部组装用户查询时使用） */
  userId?: number | string;
  pageNum?: number;
  pageSize?: number;
  /** 状态：0有效 1已过期 2已注销 */
  certificateStatus?: CertificateStatus;
}

/** 证书列表行（CertificatePageVo） */
export interface CertificatePageVo {
  /** 产权 id */
  propertyId?: number | string;
  /** 登记类型：0首次 1转让 2变更 3续期 4注销 */
  registrationType?: string;
  /** 数据名称 */
  dataName?: string;
  /** 证书 id */
  certificateId?: number | string;
  /** 证书编号 */
  certificateNo?: string;
  /** 申请人名称 */
  applicantName?: string;
  /** 证书开始时间 */
  certStartTime?: string;
  /** 证书过期时间 */
  certEndTime?: string;
  /** 长期有效标识：0短期 1长期 */
  longTermFlag?: string;
  /** 长期有效标识（中文） */
  longTermFlagText?: string;
  /** 状态：0有效 1已过期 2已注销 */
  certificateStatus?: string;
  /** 状态（中文） */
  certificateStatusText?: string;
  /** 持有权：0否 1是；为 1 才可变更 / 转让 / 注销 / 续期 */
  ownership?: string;
  /** 转让记录 ID（下载证书 PDF 时使用） */
  propertyTransId?: number | string;
}

/** 分页列表响应 */
export interface CertificateListResult {
  total?: number;
  rows?: CertificatePageVo[];
  code?: number;
  msg?: string;
}

/**
 * 分页查询证书列表
 */
export const listCertificate = (data: CertificateListQuery): AxiosPromise<CertificateListResult> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'post',
    data
  });
};

/** 按证书状态分组统计 - 请求参数（不含分页与状态筛选） */
export type CertificateStatusCountQuery = Omit<CertificateListQuery, 'pageNum' | 'pageSize' | 'certificateStatus'>;

/** 按证书状态分组统计 - 响应项（CertificateStatusCountVo） */
export interface CertificateStatusCountVo {
  /** 状态：0有效 1已过期 2已注销 */
  certificateStatus?: string;
  /** 该状态下证书总数 */
  total?: number;
}

export interface CertificateStatusCountResult {
  code?: number;
  msg?: string;
  data?: CertificateStatusCountVo[];
}

/**
 * 按证书状态分组统计总数
 */
export const countCertificateByStatus = (data: CertificateStatusCountQuery): AxiosPromise<CertificateStatusCountResult> => {
  return request({
    url: `${BASE_URL}/statusCount`,
    method: 'post',
    data
  });
};

/** 查询证书详情 - 请求参数 */
export interface CertificateDetailQuery {
  /** 证书 id */
  certificateId: number | string;
}

/** 证书详情（CertificateDetailVo） */
export interface CertificateDetailVo {
  /** 证书编号 */
  certificateNo?: string;
  /** 状态：0有效 1已过期 2已注销 */
  certificateStatus?: string;
  /** 状态（中文） */
  certificateStatusText?: string;
  /** 证书开始时间 */
  certStartTime?: string;
  /** 证书过期时间 */
  certEndTime?: string;
  /** 证书 url */
  fileUrl?: string;
  /** 转让记录 ID（下载 / 预览证书 PDF 时使用） */
  propertyTransId?: number | string;
  /** 注销时间 */
  updateTime?: string;
  /** 提交时间 */
  createTime?: string;
  /** 长期有效标识：0短期 1长期 */
  longTermFlag?: string;
  /** 长期有效标识（中文） */
  longTermFlagText?: string;
  /** 申请人名称 */
  applicantName?: string;
  /** 数据名称 */
  dataName?: string;
  /** 备注（注销原因） */
  remark?: string;
}

export interface CertificateDetailResult {
  code?: number;
  msg?: string;
  data?: CertificateDetailVo;
}

/**
 * 查询证书详情
 */
export const getCertificateDetail = (data: CertificateDetailQuery): AxiosPromise<CertificateDetailResult> => {
  return request({
    url: `${BASE_URL}/detail`,
    method: 'post',
    data
  });
};

/** 门户证书核验 - 请求参数 */
export interface CertificateVerifyQuery {
  /** 证书编号 */
  certificateNo: string;
}

/** 门户证书核验（CertificateVerifyVo） */
export interface CertificateVerifyVo {
  /** 数据名称 */
  dataName?: string;
  /** 申请人名称 */
  applicantName?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 证书开始时间 */
  certStartTime?: string;
  /** 证书过期时间 */
  certEndTime?: string;
  /** 发证时间 */
  createTime?: string;
  /** 转让记录 ID（下载 / 预览证书 PDF 时使用） */
  propertyTransId?: number | string;
}

export interface CertificateVerifyResult {
  code?: number;
  msg?: string;
  data?: CertificateVerifyVo;
}

/**
 * 门户证书核验：按证书编号直接核验
 */
export const verifyCertificate = (data: CertificateVerifyQuery): AxiosPromise<CertificateVerifyResult> => {
  return request({
    url: `${BASE_URL}/verify`,
    method: 'post',
    data
  });
};

/** 下载证书 PDF - 请求参数 */
export interface CertificateDownloadQuery {
  /** 转让记录 ID */
  propertyTransId: number | string;
}

/**
 * 下载证书 PDF
 */
export const downloadCertificatePdf = (data: CertificateDownloadQuery): Promise<Blob> => {
  return request({
    url: `${BASE_URL}/download`,
    method: 'post',
    data,
    responseType: 'blob'
  });
};

/** 扫码查询接口网关前缀：数商管理中心 /public 路径，免登录 */
const SCAN_BASE_URL = '/data-trade/public';

/**
 * 数据产权证书扫码查询返回体（对齐 Apifox PropertyCertificateQueryVo，字典已在后端转中文）
 * 说明：industryName/dataSourceName/updateFrequencyName/registrationTypeName/certificateStatusName
 *       均为转义后中文；XxxCode/dataVolume/dataVolumeUnit 为后端转义前原始值，前端展示无需使用
 */
export interface PropertyCertificateQueryVo {
  /** 数据名称（data_property.data_name） */
  dataName?: string;
  /** 行业分类（已转中文） */
  industryName?: string;
  /** 数据来源（已转中文） */
  dataSourceName?: string;
  /** 地域范围（data_property.geographical_scope） */
  geographicalScope?: string;
  /** 时域范围-开始时间 */
  timeDomainStart?: string;
  /** 时域范围-结束时间 */
  timeDomainEnd?: string;
  /** 更新频率（已转中文） */
  updateFrequencyName?: string;
  /** 数据量（已拼接：数值 + 单位，如 "100GB"） */
  dataVolumeText?: string;
  /** 数据形态（data_property.data_format） */
  dataFormat?: string;
  /** 数据产权持有主体（data_property_trans.applicant_name） */
  applicantName?: string;
  /** 登记类型（已转中文：首次登记/转让登记...） */
  registrationTypeName?: string;
  /** 登记状态（已转中文：有效/已过期/已注销） */
  certificateStatusName?: string;
  /** 证书期限-开始 */
  certStartTime?: string;
  /** 证书期限-结束 */
  certEndTime?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 证书哈希 */
  chainHash?: string;
  /** 行业 code（Service 层转义后覆盖 industryName） */
  industryCode?: string;
  /** 数据来源 code */
  dataSource?: string;
  /** 更新频率 code */
  updateFrequency?: string;
  /** 登记类型 code */
  registrationType?: string;
  /** 证书状态 code */
  certificateStatus?: string;
  /** 数据量原始值 */
  dataVolume?: number;
  /** 数据量单位 */
  dataVolumeUnit?: string;
  /** 转让记录 ID（证书 PDF 下载接口 POST /certificate/download 的唯一入参） */
  propertyTransId?: number | string;
}

export interface PropertyCertificateQueryResult {
  code?: number;
  msg?: string;
  data?: PropertyCertificateQueryVo;
}

/**
 * 数据产权证书扫码查询（免登录）
 * GET /data-trade/public/propertyCertificate/queryByNo/{certificateNo}
 */
export const queryPropertyCertificateByNo = (certificateNo: string): AxiosPromise<PropertyCertificateQueryResult> => {
  return request({
    url: `${SCAN_BASE_URL}/propertyCertificate/queryByNo/${encodeURIComponent(certificateNo)}`,
    method: 'get'
  });
};

/**
 * 数据产权证书 PDF 公共下载地址（免登录，供扫码核验页直接预览）
 * GET /data-trade/public/propertyCertificate/download/{certificateNo}
 * 说明：返回可直接交给预览组件/iframe 的相对地址（带 VITE_APP_BASE_API 前缀，走网关代理），
 *       不再走需要鉴权的 POST /data-trade/certificate/download（propertyTransId 入参）
 */
export const buildPropertyCertificateDownloadUrl = (certificateNo: string | number): string => {
  if (!certificateNo) return '';
  return `${import.meta.env.VITE_APP_BASE_API}${SCAN_BASE_URL}/propertyCertificate/download/${encodeURIComponent(certificateNo)}`;
};
