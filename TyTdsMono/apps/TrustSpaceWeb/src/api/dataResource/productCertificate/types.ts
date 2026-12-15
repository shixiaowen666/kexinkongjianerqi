export interface DataProductCertificateListVo {
  /** 序号 */
  seqNo?: number;
  /** 证书ID */
  certificateId?: number;
  /** 证书编号 */
  certificateNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 持有人 */
  providerName?: string;
  /** 颁证日期 */
  certificateTime?: string;
  /** 有效期至 */
  expireDate?: string;
  /** 状态 */
  certificateStatus?: string;
  /** 产品ID */
  prodId?: number;
}

export interface ProductCertificateListResult {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: DataProductCertificateListVo[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
}

export interface DataProductCertificateDetailVo {
  /** 证书编号 */
  certificateNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据持有人 */
  providerName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 提交时间 */
  submitTime?: string;
  /** 颁证日期 */
  certificateTime?: string;
  /** 有效期至 */
  expireDate?: string;
  /** 关联资源证书编号列表 */
  relatedCertificateNos?: string[];
  /** 状态 */
  certificateStatus?: string;
  /** 证书文件名称 */
  certificateFileName?: string;
  /** 证书文件路径 */
  fileOssId?: string;
  /** 过期时间（状态为已过期时显示） */
  expireTime?: string;
  /** 注销时间（状态为已注销时显示） */
  cancelTime?: string;
  /** 注销原因（状态为已注销时显示） */
  cancelReason?: string;
  /** 数据产品主体 / 企业名称 */
  companyName?: string;
  /** 统一社会信用代码 */
  creditCode?: string;
  /** 产品类型 */
  productType?: string;
  /** 数据主体 */
  dataSubject?: string;
  /** 更新频率 */
  updateFreq?: string;
  /** 数据规模 */
  dataScale?: string;
  /** 证书Hash字符串 */
  certHash?: string;
  /** 底部发证机构固定：山西数据交易中心 */
  issueOrg?: string;
  /** 二维码图片地址 */
  qrcodeUrl?: string;
  /** 右下角发证日期（证书底部） */
  bottomIssueDate?: string;
}

export interface ProductCertificateDetailResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 数据对象 */
  data?: DataProductCertificateDetailVo;
}

export interface ProductCertificateDetailRequest {
  /** 证书ID */
  certificateId: string | number;
}

export interface ProductCertificateCancelBody {
  /** 证书ID */
  certificateId: number;
  /** 注销原因 */
  cancelReason?: string;
}

export interface ProductCertificateOperateResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  data?: null;
}

export interface ProductCertificatePageQuery {
  /** 证书编号（模糊查询） */
  certificateNo?: string;
  /** 数据产品名称（模糊查询） */
  productName?: string;
  /** 持有人（模糊查询） */
  providerName?: string;
  /** 颁证日期-开始 */
  beginTime?: string;
  /** 颁证日期-结束 */
  endTime?: string;
  /** 证书状态：有效 已过期 已注销 */
  certificateStatus?: string;
  /** 产品类型名称 */
  productTypeName?: string;
  /** 数据主体 */
  dataSubject?: string;
  /** 更新频率 */
  updateFreq?: string;
  /** 数据规模 */
  dataScale?: string;
  /** 统一社会信用代码 */
  creditCode?: string;
  /** 产品ID */
  prodId?: number;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序的方向desc或者asc */
  isAsc?: string;
}

export interface ProductCertificateFormQuery extends ProductCertificatePageQuery {
  issueDate?: string[] | null;
}

export const PRODUCT_CERTIFICATE_STATUS_OPTIONS = [
  { label: '有效', value: '有效' },
  { label: '已过期', value: '已过期' },
  { label: '已注销', value: '已注销' }
];
