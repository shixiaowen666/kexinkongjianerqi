/**
 * 标题：      api/trustspace/portal/types.ts
 * 功能：      子空间门户（免登录）接口类型，与后端 org.dromara.trustspace.portal.domain.{vo,bo} 严格一致
 * 说明：      slug = fin/cul/med/ind/geo/met/log（空间编码小写）；所有联系方式字段后端已脱敏。
 * 当前版本：   2.2
 * 创建信息：   AI研发（W2） 2026-12-11
 * 修改记录：   2026-12-12 AI研发（W2）PortalConsultBo.consultType（ORDER）；PortalAboutVo 联系人脱敏字段
 *             2026-12-12 AI研发（W2）第 5 轮：PortalVisitBo COLUMN / objName；PortalKnowledgeVo（W4 公开知识）
 *             2026-12-13 AI研发（W2）R7：PortalNewsVo / PortalNewsQuery（F-3 新闻中心）；PortalDemandPublishBo / PortalDemandMineVo（F-15 门户发布需求）
 */
import type { PageQuery, ApproveLogVo, AttachmentVo } from '../types';

export interface PortalColumn {
  code: string;
  name: string;
  sort?: number;
}

export interface PortalBanner {
  bannerId: number | string;
  ossId?: number | string;
  url?: string;
  title?: string;
  linkUrl?: string;
  sortNo?: number;
}

export interface PortalRecommend {
  partnerId: number | string;
  partnerName: string;
  displayName?: string;
  logoOssId?: number | string;
  logoUrl?: string;
  partnerLevel?: string;
  sortNo?: number;
}

export interface PortalStats {
  productCount: number;
  resourceCount: number;
  partnerCount: number;
  demandCount: number;
  orderCount: number;
  tradeAmount: number;
}

/** GET /trustspace/portal/{slug}/config */
export interface PortalSpaceVo {
  configId?: number | string;
  spaceId: number | string;
  spaceName: string;
  spaceCode: string;
  slug: string;
  industryCode: string;
  spaceStatus: string;
  portalUrl?: string;
  portalTitle?: string;
  logoOssId?: number | string;
  logoUrl?: string;
  themeColor?: string;
  slogan?: string;
  intro?: string;
  positioning?: string;
  mainSources?: string;
  operatorSubject?: string;
  industryTags?: string;
  columnsJson?: string;
  columns: PortalColumn[];
  publishTime?: string;
  effectiveTime?: string;
  published?: boolean;
  banners?: PortalBanner[];
  recommends?: PortalRecommend[];
  stats?: PortalStats;
}

/** 交易大厅卡片（产品 / 资源统一） */
export interface PortalTradeItemVo {
  itemId: number | string;
  objType: 'PRODUCT' | 'RESOURCE';
  objId: number | string;
  objCode?: string;
  objName: string;
  objSubType?: string;
  industryCode?: string;
  subjectId?: number | string;
  subjectName?: string;
  deliveryMode?: string;
  updateFreq?: string;
  dataScale?: string;
  securityLevel?: string;
  priceType?: 'FIXED' | 'NEGOTIABLE' | string;
  price?: number | null;
  priceUnit?: string;
  summary?: string;
  version?: string;
  tradeCount?: number;
  tradeAmount?: number;
  visitCount?: number;
  heatTag?: string;
  reviewScore?: number | null;
  reviewCount?: number;
  shelfDesc?: string;
  shelfTime?: string;
  updateTime?: string;
}

export interface PortalReviewVo {
  reviewId: number | string;
  reviewerName?: string;
  score: number;
  content?: string;
  reviewTime?: string;
}

export interface PortalTradeRecordVo {
  orderNo?: string;
  buyerName?: string;
  amount?: number;
  orderStatus?: string;
  orderTime?: string;
}

export interface PortalProductDetailVo extends PortalTradeItemVo {
  specDesc?: string;
  dataScope?: string;
  apiDoc?: string;
  sampleJson?: string;
  scenesJson?: string;
  casesJson?: string;
  partnerId?: number | string;
  partnerLevel?: string;
  reviews: PortalReviewVo[];
  tradeRecords: PortalTradeRecordVo[];
  related: PortalTradeItemVo[];
}

export interface PortalResourceFieldVo {
  fieldId?: number | string;
  fieldName?: string;
  fieldCode?: string;
  fieldType?: string;
  fieldDesc?: string;
  sortNo?: number;
  [key: string]: unknown;
}

export interface PortalResourceDetailVo extends PortalTradeItemVo {
  categoryL1?: string;
  categoryL2?: string;
  sourceDept?: string;
  businessDesc?: string;
  dataScaleDesc?: string;
  providerName?: string;
  sampleJson?: string;
  fields: PortalResourceFieldVo[];
  related: PortalTradeItemVo[];
}

export interface PortalDemandVo {
  shelfId: number | string;
  demandId: number | string;
  demandNo?: string;
  demandName: string;
  proposerType?: string;
  proposerName?: string;
  industryCode?: string;
  demandType?: string;
  urgency?: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  description?: string;
  expectedDate?: string;
  demandStatus?: string;
  tags?: string;
  contactName?: string;
  contactPhone?: string;
  followCount?: number;
  shelfDesc?: string;
  validUntil?: string;
  publishTime?: string;
  visitCount?: number;
  consultCount?: number;
}

export interface PortalPartnerVo {
  partnerId: number | string;
  partnerNo?: string;
  subjectId?: number | string;
  partnerName: string;
  displayName?: string;
  logoOssId?: number | string;
  logoUrl?: string;
  subjectType?: string;
  roles: string[];
  capabilityTags: string[];
  partnerLevel?: string;
  coopStatus?: string;
  coopStartDate?: string;
  regionCity?: string;
  intro?: string;
  capabilityDesc?: string;
  businessScope?: string;
  registerCapital?: number | null;
  establishDate?: string;
  contactName?: string;
  contactPhone?: string;
  creditCode?: string;
  ratingScore?: number | null;
  productCount?: number;
  visitCount?: number;
  recommended?: boolean;
  products?: PortalTradeItemVo[];
}

/** 已发布场景方案（reslib TsSolutionVo 门户用到的子集） */
export interface PortalSolutionVo {
  solutionId: number | string;
  solutionNo?: string;
  solutionName: string;
  industryCode?: string;
  industryName?: string;
  sceneSummary?: string;
  approach?: string;
  archUrl?: string;
  caseDesc?: string;
  publishTime?: string;
  productCount?: number;
  resourceCount?: number;
}

export interface PortalAdvantageVo {
  icon: string;
  title: string;
  desc: string;
}

/** GET /trustspace/portal/{slug}/home */
export interface PortalHomeVo {
  config: PortalSpaceVo;
  hotProducts: PortalTradeItemVo[];
  latestDemands: PortalDemandVo[];
  recommendPartners: PortalPartnerVo[];
  solutions: PortalSolutionVo[];
  /** E-10：运营推荐产品（空 = 未配置，前端回落 hotProducts） */
  recommendProducts?: PortalTradeItemVo[];
  /** E-10：solutions 是否来自运营推荐 */
  solutionsRecommended?: boolean;
  advantages: PortalAdvantageVo[];
}

/** GET /trustspace/portal/{slug}/about */
export interface PortalAboutVo {
  config: PortalSpaceVo;
  mainSourceList: string[];
  industryTagList: string[];
  advantages: PortalAdvantageVo[];
  strategicPartners: PortalPartnerVo[];
  /** 空间负责人（后端 MaskUtils.name 脱敏） */
  contactName?: string;
  /** 联系电话（后端 MaskUtils.phone 脱敏） */
  contactPhone?: string;
}

// ---------------------------------------------------------------- 查询入参
export interface PortalTradeQuery extends PageQuery {
  objType?: 'PRODUCT' | 'RESOURCE' | '';
  subType?: string;
  priceType?: 'FIXED' | 'NEGOTIABLE' | '';
  priceMin?: number;
  priceMax?: number;
  updateFreq?: string;
  heatTag?: string;
  subjectId?: number | string;
  keyword?: string;
  orderBy?: 'hot' | 'new' | 'visit' | 'priceAsc' | 'priceDesc';
}

export interface PortalDemandQuery extends PageQuery {
  demandType?: string;
  urgency?: string;
  keyword?: string;
}

export interface PortalPartnerQuery extends PageQuery {
  partnerLevel?: string;
  role?: string;
  subjectType?: string;
  keyword?: string;
}

// ---------------------------------------------------------------- 写入参
export interface PortalConsultBo {
  objType: 'PRODUCT' | 'DEMAND' | 'RESOURCE' | 'PARTNER';
  objId: number | string;
  content: string;
  consultName?: string;
  consultPhone?: string;
  /** CONSULT 咨询（默认，可匿名留资）/ ORDER 订购·申请使用意向（须登录，仅 PRODUCT / RESOURCE） */
  consultType?: 'CONSULT' | 'ORDER';
}

export interface PortalVisitBo {
  /** COLUMN = 列表页 / 栏目级 PV（objId 为栏目序号 trade=2 / demand=3 / merchant=4，与 columns.sort 一致） */
  objType: 'RESOURCE' | 'PRODUCT' | 'SOLUTION' | 'KNOWLEDGE' | 'PARTNER' | 'DEMAND' | 'COLUMN';
  objId: number | string;
  objName?: string;
}

/** W4 门户公开知识（GET /trustspace/knowledge/public/{list,{id}}，与 TsKnowledgePublicVo 一致） */
export interface PortalKnowledgeVo {
  id: number | string;
  category: string;
  categoryName?: string;
  title: string;
  summary?: string;
  source?: string;
  effectiveDate?: string;
  tags?: string;
  topFlag?: string;
  readCount?: number;
  publishTime?: string;
  /** 仅详情返回；后端已 sanitize（script / iframe / on* 事件 / javascript: 已剔除） */
  content?: string;
  attachments?: AttachmentVo[];
}

/** POST /trustspace/portal/join/submit（登录态） */
export interface PortalJoinBo {
  slug?: string;
  spaceId?: number | string;
  subjectName: string;
  creditCode: string;
  subjectType: string;
  legalPerson: string;
  registerCapital?: number;
  establishDate?: string;
  registerAddress?: string;
  businessScope?: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  licenseOssIds: (number | string)[];
  certOssIds?: (number | string)[];
  applyRole: string;
  industryCodes: string[];
  capabilityDesc?: string;
  joinDesc?: string;
}

export interface PortalJoinVo {
  applyId: number | string;
  applyNo: string;
  spaceId: number | string;
  spaceName?: string;
  subjectName: string;
  creditCode?: string;
  subjectType?: string;
  applyRole?: string;
  industryCodes?: string;
  legalPerson?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  auditStatus: string;
  rejectReason?: string;
  auditTime?: string;
  applyTime?: string;
  qualifications: AttachmentVo[];
  logs: ApproveLogVo[];
}

/** 子空间新闻（F-3，TsPortalNewsVo；列表 / top 不含 content，详情含） */
export interface PortalNewsVo {
  newsId: number | string;
  title: string;
  summary?: string;
  coverUrl?: string;
  content?: string;
  source?: string;
  author?: string;
  publishTime?: string;
  topFlag?: string;
  readCount?: number;
}

export interface PortalNewsQuery extends PageQuery {
  keyword?: string;
}

/** 门户发布需求（F-15）：TsDemandBo 子集，spaceId / ownerDeptId / saveAsDraft 由后端按 slug 处理 */
export interface PortalDemandPublishBo {
  demandName: string;
  proposerType?: string;
  proposerName: string;
  industryCode: string;
  demandType: string;
  urgency?: string;
  budgetMin?: number;
  budgetMax?: number;
  expectedDate?: string;
  description: string;
  tags?: string;
  contactName?: string;
  contactPhone?: string;
  attachmentOssIds?: Array<number | string>;
}

/** 我发布的需求（TsDemandMineVo） */
export interface PortalDemandMineVo {
  demandId: number | string;
  demandNo: string;
  demandName: string;
  industryCode?: string;
  demandType?: string;
  urgency?: string;
  budgetMin?: number;
  budgetMax?: number;
  description?: string;
  demandStatus?: string;
  followCount?: number;
  shelfStatus?: string;
  auditStatus?: string;
  auditRemark?: string;
  publishTime?: string;
  createTime?: string;
}
