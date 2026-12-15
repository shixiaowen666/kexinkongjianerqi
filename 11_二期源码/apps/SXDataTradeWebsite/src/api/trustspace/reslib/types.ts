/**
 * 标题：      api/trustspace/reslib/types.ts
 * 功能：      运营资源库契约（资源目录 / 产品目录 / 场景方案 / 便捷申请），与后端 reslib/domain/{bo,vo} 一致
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import type { AttachmentVo, PageQuery } from '../types';
import type { P1ResourceFieldDTO } from './phase1';

export type ShelfState = 'ON' | 'OFF' | 'AUDITING' | null | undefined;

// ---------------------------------------------------------------- 资源
export interface TsResourceCardVo {
  resourceId: number | string;
  resourceCode: string;
  resourceName: string;
  resourceType: string;
  categoryL1?: string;
  categoryL2?: string;
  industryCode?: string;
  sourceDept?: string;
  subjectId?: number | string;
  subjectName?: string;
  businessDesc?: string;
  updateFreq?: string;
  dataScale?: string;
  dataScaleDesc?: string;
  securityLevel?: string;
  visitCount: number;
  spaceShelfStatus: ShelfState;
  updateTime?: string;
}

export interface TsResourceDetailVo extends TsResourceCardVo {
  providerName?: string;
  providerContactMasked?: string;
  sampleJson?: string;
  fields: P1ResourceFieldDTO[];
  relatedProducts: TsProductCardVo[];
}

export interface TsResourceQuery extends PageQuery {
  keyword?: string;
  types?: string[];
  categoryL1?: string;
  categoryL2?: string;
  sourceDept?: string;
  securityLevels?: string[];
  dataScale?: string;
  updateFrom?: string;
  updateTo?: string;
  orderBy?: 'visitCount' | 'updateTime' | 'resourceName';
  asc?: boolean;
}



export interface CategoryNode {
  label: string;
  children?: CategoryNode[];
}

// ---------------------------------------------------------------- 产品
export interface TsProductCardVo {
  productId: number | string;
  productCode: string;
  productName: string;
  productType?: string;
  industryCode?: string;
  subjectId?: number | string;
  subjectName?: string;
  deliveryMode?: string;
  priceType?: 'FIXED' | 'NEGOTIABLE' | string;
  price?: number | null;
  priceUnit?: string;
  productDesc?: string;
  version?: string;
  tradeCount?: number;
  tradeAmount?: number;
  heatTag?: 'HOT' | 'ACTIVE' | 'NEW' | null;
  visitCount: number;
  spaceShelfStatus: ShelfState;
  updateTime?: string;
}

export interface TsProductDetailVo extends TsProductCardVo {
  specDesc?: string;
  dataScope?: string;
  apiDoc?: string;
  sampleJson?: string;
  scenesJson?: string;
  casesJson?: string;
  relatedProducts: TsProductCardVo[];
}

export interface TsProductQuery extends PageQuery {
  keyword?: string;
  industryCode?: string;
  deliveryModes?: string[];
  subjectId?: number | string;
  priceMin?: number;
  priceMax?: number;
  updateFrom?: string;
  updateTo?: string;
  heatTag?: string;
  orderBy?: 'tradeCount' | 'tradeAmount' | 'price' | 'updateTime';
  asc?: boolean;
}

// ---------------------------------------------------------------- 方案
export interface TsSolutionRelVo {
  objId: number | string;
  objName?: string;
  objCode?: string;
  sortNo?: number;
  available?: boolean;
}

export interface TsSolutionVo {
  solutionId: number | string;
  solutionNo: string;
  spaceId?: number | string;
  spaceName?: string;
  solutionName: string;
  industryCode: string;
  industryName?: string;
  sceneSummary: string;
  approach?: string | null;
  archOssId?: number | string;
  archUrl?: string;
  caseDesc?: string;
  publishStatus: 'DRAFT' | 'PUBLISHED' | 'OFFLINE';
  publishTime?: string;
  ownerUserId?: number | string;
  ownerName?: string;
  ownerDeptId?: number | string;
  productCount?: number;
  resourceCount?: number;
  refCount?: number;
  attachmentCount?: number;
  editable?: boolean;
  createBy?: number | string;
  createTime?: string;
  updateTime?: string;
  products?: TsSolutionRelVo[];
  resources?: TsSolutionRelVo[];
  attachments?: AttachmentVo[];
}

export interface TsSolutionQuery extends PageQuery {
  keyword?: string;
  industryCodes?: string[];
  statusList?: string[];
  updateFrom?: string;
  updateTo?: string;
  relObjName?: string;
  mineOnly?: boolean;
}

export interface TsSolutionBo {
  solutionId?: number | string;
  spaceId?: number | string;
  solutionName: string;
  industryCode: string;
  sceneSummary: string;
  approach: string;
  archOssId?: number | string;
  caseDesc?: string;
  productIds?: (number | string)[];
  resourceIds?: (number | string)[];
  attachmentIds?: (number | string)[];
}
