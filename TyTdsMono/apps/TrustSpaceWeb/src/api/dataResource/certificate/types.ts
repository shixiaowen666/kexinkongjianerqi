/**
 * 标题：      certificate/types.ts
 * 功能：      数据资源证书管理相关类型
 * 说明：      字段对齐 Apifox「基础支撑模块平台 / 数据相关接口 / 数据资源证书管理」
 *            证书状态使用字典 data_resource_certificate
 *            所有 ID 字段使用 string，避免大整型精度丢失
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-16
 * 修改内容：      formatCertificateStatusText 空值由“-”改为“无”
 */
import { selectDictLabel } from '@/utils/ruoyi';

/** 数据资源证书列表视图 DataResourceCertificateListVo */
export interface ResourceCertificateListVO {
  /** 序号 */
  seqNo?: string;
  /** 证书ID */
  certificateId?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 资源ID */
  resourceId?: string;
  /** 资源名称 */
  resourceName?: string;
  /** 资源持有方 */
  resourceOwner?: string;
  /** 颁证日期 */
  issueTime?: string;
  /** 有效期至 */
  expireTime?: string;
  /** 证书状态：字典 data_resource_certificate */
  certificateStatus?: string;
  /** 证书状态名称 */
  certificateStatusName?: string;
}

/** 数据资源证书详情视图 DataResourceCertificateDetailVo */
export interface ResourceCertificateDetailVO extends ResourceCertificateListVO {
  /** 公示ID */
  publicityId?: string;
  /** 证书PDF文件OSS ID */
  certificateOssId?: string;
  /** 证书文件名称 */
  certificateFileName?: string;
  /** 证书文件地址 */
  certificateFileUrl?: string;
  /** 证书文件摘要 */
  certificateHash?: string;
  /** 发证机构 */
  issuerName?: string;
  /** 注销人ID */
  cancelBy?: string;
  /** 注销时间 */
  cancelTime?: string;
  /** 注销原因 */
  cancelReason?: string;
}

/** 分页查询参数 */
export interface ResourceCertificateQuery {
  /** 证书编号 */
  certificateNo?: string;
  /** 资源名称 */
  resourceName?: string;
  /** 资源持有方 */
  resourceOwner?: string;
  /** 颁证开始日期 */
  issueStartDate?: string;
  /** 颁证结束日期 */
  issueEndDate?: string;
  /** 证书状态：字典 data_resource_certificate */
  certificateStatus?: string;
  pageSize?: number;
  pageNum?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 列表页表单查询（含颁证日期区间展示字段） */
export interface ResourceCertificateFormQuery extends ResourceCertificateQuery {
  /** 颁证日期区间（仅前端展示，提交时拆为 issueStartDate/issueEndDate） */
  issueDateRange?: string[] | null;
}

/** TableDataInfoDataResourceCertificateListVo */
export interface ResourceCertificateListResult {
  total: number;
  rows: ResourceCertificateListVO[];
  code?: number;
  msg?: string;
}

/** 注销证书 DataResourceCertificateCancelBo */
export interface ResourceCertificateCancelBo {
  /** 证书ID */
  certificateId: string;
  /** 注销原因 */
  cancelReason: string;
}

/** 是否可注销：字典值 1-有效 */
export const canCancelCertificate = (certificateStatus?: string | null): boolean => {
  return String(certificateStatus ?? '') === '1';
};

/**
 * 证书状态展示文案：使用字典 data_resource_certificate 的 dictLabel；空为「无」
 */
export const formatCertificateStatusText = (dictOptions: any, certificateStatus?: string | null): string => {
  if (certificateStatus == null || certificateStatus === '') {
    return '无';
  }
  return selectDictLabel(dictOptions, String(certificateStatus)) || String(certificateStatus);
};
