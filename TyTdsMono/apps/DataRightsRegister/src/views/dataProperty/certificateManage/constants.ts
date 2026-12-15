/**
 * 标题：         constants.ts
 * 功能：         证书管理模块常量（选项 value 与接口编码一致）
 * 当前版本：     1.1
 * 创建人：       杨一良
 * 创建信息：     Created on 2026-06-12
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-11-24：删除已无消费方的 CERTIFICATE_STATUS_LABEL_MAP（状态文案改走 certificate_status 字典）
 */
/** 证书状态：0有效 1已过期 2已注销 */
export const CERTIFICATE_STATUS_OPTIONS = [
  { label: '有效', value: '0', tabLabel: '有效' },
  { label: '已过期', value: '1', tabLabel: '已过期' },
  { label: '已注销', value: '2', tabLabel: '已注销' }
] as const;

export type CertificateStatus = (typeof CERTIFICATE_STATUS_OPTIONS)[number]['value'];
