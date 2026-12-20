/**
 * 标题：      certificateVerify/index.ts
 * 功能：      证书扫码核验接口（免登录）
 * 说明：      对接 Apifox「基础支撑模块平台 / 证书扫码查询」；供扫码直达的免鉴权白名单页面使用，
 *             网关路径 = /basic-support + Apifox 文档路径
 * 当前版本：  1.2
 * 创建人：    沈鑫
 * 创建信息：  Created on 2026-11-06
 * 修改记录：
 * 修改人：        沈鑫
 *   -  2026-11-06：创建证书扫码核验接口封装；先对接数据产品证书扫码查询；
 *              按实际返回修正 ProductCertificateQueryVo（证书文件为 certificateOssFileFileUrl 预览地址，
 *              附件字段为 OssFileVo 对象：dataSampleFile/complianceFile/dataSourceStatementFile/safeLevelFile/evaluationReportFile）
 *   -  2026-11-09：新增数据资源证书扫码查询接口 queryResourceCertificateByNo 及 ResourceCertificateQueryVo
 *              （字段对齐 Apifox GET /public/certificate/resource/queryByNo/{certificateNo} 返回体）；
 *              参考产品证书实际返回预留 certificateOssFile/certificateOssFileFileUrl 证书文件字段供 PDF 渲染
 *   -  2026-12-11：ProductCertificateQueryVo 五个声明类附件字段改为 List 数组结构（dataSampleFileList 等），对齐后端实际返回
 */
import request from '@/utils/request';

const baseUrl = '/basic-support';

/**
 * 数据资源证书扫码查询返回体（对齐 Apifox ResourceCertificateQueryVo，字典已在后端转中文）
 * 说明：resourceFormat/dataSource/industryName/containPersonalInfo/registerStatusName 均为转义后中文；
 *       XxxCode 字段为后端转义前原始 code，前端展示无需使用
 */
export interface ResourceCertificateQueryVo {
  /** 数据资源名称 */
  resourceName?: string;
  /** 数据持有人（企业名称） */
  resourceOwner?: string;
  /** 统一社会信用代码 */
  creditCode?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 颁证日期 */
  issueTime?: string;
  /** 有效期至 */
  expireTime?: string;
  /** 资源格式（已转中文） */
  resourceFormat?: string;
  /** 数据来源（已转中文） */
  dataSource?: string;
  /** 是否涉及个人信息：是/否 */
  containPersonalInfo?: string;
  /** 证书存证哈希值 */
  certificateHash?: string;
  /** 发证机构 */
  issuerName?: string;
  /** 资源标识符（data_resource.resource_no） */
  resourceNo?: string;
  /** 资源摘要 */
  resourceAbstract?: string;
  /** 行业分类（中文名） */
  industryName?: string;
  /** 持有方标识码（data_resource.identity_id） */
  holderCode?: string;
  /** 登记状态（中文：生效中/已过期/已注销） */
  registerStatusName?: string;
  /** 资源格式 code（后端转义 resourceFormat 前的原始值） */
  resourceFormatCode?: string;
  /** 数据来源 code（后端转义 dataSource 前的原始值） */
  dataSourceCode?: string;
  /** 行业分类 code（后端转义 industryName 前的原始值） */
  industryCode?: string;
  /** 证书状态 code（后端转义 registerStatusName 前的原始值） */
  certificateStatus?: string;
  /** 是否涉及个人信息原始值（0/1，后端转成是/否后覆盖 containPersonalInfo） */
  personalInformation?: number;
  /** 资源 ID（后端查信用代码用） */
  resourceId?: number;
  /** 证书文件 OSS 主键（Apifox 文档未定义，参考产品证书实际返回预留，联调确认） */
  certificateOssFile?: string;
  /** 证书文件 OSS 预览地址（页面 PDF 渲染数据源，同上预留） */
  certificateOssFileFileUrl?: string;
}

/** 数据产品证书扫码查询返回体（对齐 Apifox ProductCertificateQueryVo，字典已转中文） */
export interface ProductCertificateQueryVo {
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识码（data_product.prod_no） */
  productNo?: string;
  /** 产品描述 */
  description?: string;
  /** 数据规模（已拼接：数值 + 单位，如 100GB） */
  dataScale?: string;
  /** 更新频率（已拼接：数值 + 单位，如 2次/月） */
  updateFreq?: string;
  /** 关联数据资源标识码列表 */
  relatedResourceNos?: string[];
  /** 关联数据资源名称列表（与 relatedResourceNos 一一对应） */
  relatedResourceNames?: string[];
  /** 数据主体（已转中文） */
  dataSubject?: string;
  /** 地域分类（已转中文） */
  productRegion?: string;
  /** 产品标签 */
  productLabel?: string;
  /** 行业分类（中文名） */
  industryName?: string;
  /** 产品类型（已转中文） */
  productType?: string;
  /** 使用限制 */
  limitations?: string;
  /** 是否涉及个人信息：是/否 */
  containPersonalInfo?: string;
  /** 数据产品持有主体 */
  providerName?: string;
  /** 持有方标识码（data_product.identity_id） */
  holderCode?: string;
  /** 登记状态（生效中/已过期/已注销） */
  registerStatusName?: string;
  /** 证书期限开始（颁证日期） */
  issueTime?: string;
  /** 证书期限结束（有效期至） */
  expireDate?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 存证哈希值 */
  chainHash?: string;
  /** 统一社会信用代码 */
  creditCode?: string;
  /** 证书文件 OSS 主键 */
  certificateOssFile?: string;
  /** 证书文件名 */
  certificateOssFileFileName?: string;
  /** 证书文件 OSS 预览地址（页面 PDF 渲染数据源） */
  certificateOssFileFileUrl?: string;
  /** 证书文件列表（ossId/fileName/fileUrl 三元组） */
  certificateOssFileList?: OssFileVo[];
  /** 数据样例文件列表（ossId/fileName/fileUrl 三元组） */
  dataSampleFileList?: OssFileVo[] | null;
  /** 合法合规声明文件列表 */
  complianceFileList?: OssFileVo[] | null;
  /** 数据来源声明文件列表 */
  dataSourceStatementFileList?: OssFileVo[] | null;
  /** 安全分级分类文件列表 */
  safeLevelFileList?: OssFileVo[] | null;
  /** 数据质量/产品价值评估报告文件列表 */
  evaluationReportFileList?: OssFileVo[] | null;
}

/** OSS 文件三元组 */
export interface OssFileVo {
  ossId: string;
  fileName: string;
  fileUrl: string;
}

/** 扫码查询接口统一响应体 */
interface QueryResult<T> {
  code: number;
  msg: string;
  data: T;
}

/**
 * 数据产品证书扫码查询（免登录）
 * GET /basic-support/public/certificate/product/queryByNo/{certificateNo}
 */
export const queryProductCertificateByNo = (certificateNo: string): Promise<QueryResult<ProductCertificateQueryVo>> => {
  return request({
    url: `${baseUrl}/public/certificate/product/queryByNo/${encodeURIComponent(certificateNo)}`,
    method: 'get'
  });
};

/**
 * 数据资源证书扫码查询（免登录）
 * GET /basic-support/public/certificate/resource/queryByNo/{certificateNo}
 */
export const queryResourceCertificateByNo = (certificateNo: string): Promise<QueryResult<ResourceCertificateQueryVo>> => {
  return request({
    url: `${baseUrl}/public/certificate/resource/queryByNo/${encodeURIComponent(certificateNo)}`,
    method: 'get'
  });
};
