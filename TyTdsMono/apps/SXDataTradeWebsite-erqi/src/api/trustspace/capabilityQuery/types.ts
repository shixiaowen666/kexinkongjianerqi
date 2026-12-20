/**
 * 标题：      api/trustspace/capabilityQuery/types.ts
 * 功能：      能力资源库只读（P06）类型契约
 * 说明：      与后端 org.dromara.trustspace.capability.domain.{vo,bo}（W4 只读视图）一致；登记 / 编辑类型由 W3 定义。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W4） 2026-12-12
 */
import type { PageQuery } from '../types';

export type CapSource = 'INTERNAL' | 'PARTNER';
export type CapabilityType = 'REGISTER' | 'EVALUATE' | 'MATCH' | 'SOLUTION' | 'TECH' | 'CONSULT' | 'TRAIN';

export interface CapabilityProviderVo {
  userId: number | string;
  userName?: string;
  deptId?: number | string;
  deptName?: string;
}

export interface TsCapabilityViewVo {
  capabilityId: number | string;
  capabilityNo: string;
  spaceId?: number | string;
  capSource: CapSource;
  partnerId?: number | string;
  partnerName?: string;
  capabilityName: string;
  capabilityType: CapabilityType;
  serviceContent: string;
  providerNames?: string;
  providerDeptId?: number | string;
  providerDept?: string;
  sceneTags?: string;
  /** 脱敏；明文经 getCapabilityContact 留痕获取 */
  contactPhone?: string;
  status: '0' | '1';
  createTime?: string;
  updateTime?: string;
  remark?: string;
  providers?: CapabilityProviderVo[];
}

export interface TsCapabilityQuery extends PageQuery {
  keyword?: string;
  capSource?: CapSource | '';
  capabilityTypes?: string[] | string;
  sceneTags?: string[] | string;
  activeOnly?: boolean;
  partnerId?: number | string;
}

export interface SceneTagItem {
  tag: string;
  count: number;
}
