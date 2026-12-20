/**
 * 标题：      api/trustspace/capability/types.ts
 * 功能：      生态能力目录（P17）类型契约
 * 说明：      与后端 org.dromara.trustspace.capability.domain.{vo,bo} 字段一致；W4 只读 ts_capability，字段名稳定。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-12
 */
import type { AuditFields, PageQuery } from '../types';

export type CapSource = 'INTERNAL' | 'PARTNER';
export type CapabilityType = 'REGISTER' | 'EVALUATE' | 'MATCH' | 'SOLUTION' | 'TECH' | 'CONSULT' | 'TRAIN';

export interface TsCapabilityProviderVo {
  id?: number | string;
  capabilityId?: number | string;
  userId: number | string;
  userName?: string;
  deptId?: number | string;
  deptName?: string;
  sortNo?: number;
}

export interface TsCapabilityVo extends AuditFields {
  capabilityId: number | string;
  capabilityNo: string;
  spaceId?: number | string;
  spaceName?: string;
  capSource: CapSource;
  partnerId?: number | string;
  partnerName?: string;
  partnerNo?: string;
  capabilityName: string;
  capabilityType: CapabilityType;
  serviceContent: string;
  providerNames?: string;
  providerDeptId?: number | string;
  providerDept?: string;
  sceneTags?: string;
  contactPhone?: string;
  /** 0 启用 / 1 停用 */
  status: '0' | '1';
  remark?: string;
  providers?: TsCapabilityProviderVo[];
}

export interface TsCapabilityQuery extends PageQuery {
  keyword?: string;
  spaceId?: number | string;
  capSource?: CapSource | '';
  capabilityTypes?: string[];
  sceneTag?: string;
  partnerId?: number | string;
  status?: '0' | '1' | '';
}

export interface TsCapabilityBo {
  capabilityId?: number | string;
  spaceId?: number | string;
  capSource: CapSource;
  partnerId?: number | string;
  capabilityName: string;
  capabilityType: CapabilityType | '';
  serviceContent: string;
  sceneTags?: string;
  contactPhone?: string;
  remark?: string;
  providerUserIds?: (number | string)[];
}
