/**
 * 标题：      constants.ts
 * 功能：      使用方合同管理前端常量
 * 说明：      筛选项、路由等仅前端使用的常量（与接口枚举值对齐）
 * 开发信息：   Created by 郭旭东 2026-07-21
 */
import { CONTRACT_AGREEMENT_SIGN_TYPE, CONTRACT_AGREEMENT_STATUS } from '@/api/userCenter/contractManage/types';

/** 合同状态筛选项：0待签订 / 1已签订 / 2已归档（elTagType 供 dict-tag 着色） */
export const STATUS_OPTIONS = [
  { label: '待签订', value: CONTRACT_AGREEMENT_STATUS.PENDING, elTagType: 'warning' },
  { label: '已签订', value: CONTRACT_AGREEMENT_STATUS.SIGNED, elTagType: 'success' },
  { label: '已归档', value: CONTRACT_AGREEMENT_STATUS.ARCHIVED, elTagType: 'info' }
] as const;

/** 合同类型筛选项：1线上 / 2线下 */
export const SIGN_TYPE_OPTIONS = [
  { label: '线上合同', value: CONTRACT_AGREEMENT_SIGN_TYPE.ONLINE },
  { label: '线下合同', value: CONTRACT_AGREEMENT_SIGN_TYPE.OFFLINE }
] as const;

/** 使用方合同详情路由 */
export const USER_CONTRACT_DETAIL_PATH = '/userContractDetail';
