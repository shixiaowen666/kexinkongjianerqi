/**
 * 标题：      format.ts
 * 功能：      使用方合同管理展示格式化
 * 说明：      金额、状态/类型文案等纯展示工具（优先使用接口 Label 字段）
 *             已废弃：formatValidPeriod / formatValidRangeText（有效期展示统一改由
 *             公共组件 TimeRangeText 渲染，带时分秒时 hover 显示完整时间），于 2026-11-09 移除
 * 开发信息：   Created by 郭旭东 2026-07-21
 * 修改记录：
 * 修改人：       沈鑫
 *   - 2026-09-16：空值展示由“-”改为“无”（原作者：郭旭东）
 *   - 2026-11-09：删除纯展示函数 formatValidPeriod / formatValidRangeText（有效期统一改用公共组件 TimeRangeText）
 */
import type { ContractAgreementListVo, ContractAgreementPartyType } from '@/api/userCenter/contractManage/types';
import { CONTRACT_AGREEMENT_PARTY_TYPE } from '@/api/userCenter/contractManage/types';
import { SIGN_TYPE_OPTIONS, STATUS_OPTIONS } from './constants';

/** 合同金额展示 */
export const formatAmount = (amount?: number | string): string => {
  if (amount == null || amount === '' || Number.isNaN(Number(amount))) return '无';
  return `¥ ${Number(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** 状态文案：优先接口 statusLabel */
export const resolveStatusLabel = (row: Pick<ContractAgreementListVo, 'status' | 'statusLabel'>): string => {
  return row.statusLabel || STATUS_OPTIONS.find((item) => item.value === String(row.status ?? ''))?.label || row.status || '无';
};

/** 类型文案：优先接口 signTypeLabel */
export const resolveSignTypeLabel = (row: Pick<ContractAgreementListVo, 'signType' | 'signTypeLabel'>): string => {
  return row.signTypeLabel || SIGN_TYPE_OPTIONS.find((item) => item.value === String(row.signType ?? ''))?.label || row.signType || '无';
};

/** 组装导出文件名 */
export const buildExportFileName = (partyType: ContractAgreementPartyType, agreementNo?: string | number, id?: string | number): string => {
  const partyLabel = partyType === CONTRACT_AGREEMENT_PARTY_TYPE.BUYER ? '买方' : '卖方';
  const no = agreementNo || id || 'contract';
  return `${no}_${partyLabel}合同.pdf`;
};
