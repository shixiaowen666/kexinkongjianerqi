/**
 * 标题：      spacePortal/components/portalLabels.ts
 * 功能：      门户端展示用字典兜底（免登录页面不能调 /system/dict，取值与 05_dict.sql 一致）
 * 说明：      仅做 code → label；状态值仍使用后端枚举字符串，不在页面自造。
 * 当前版本：   2.1
 * 创建信息：   AI研发（W2） 2026-12-11
 * 修改记录：
 *   - 2026-12-14 v2.1 R8-B：SECURITY_LEVEL_LABEL（门户详情「PUBLIC」裸枚举，UA-78）
 */
export const OBJ_TYPE_LABEL: Record<string, string> = { PRODUCT: '数据产品', RESOURCE: '数据资源' };
export const PRODUCT_TYPE_LABEL: Record<string, string> = { API: 'API 接口', DATASET: '数据集', REPORT: '分析报告', MODEL: '模型' };
export const RESOURCE_TYPE_LABEL: Record<string, string> = { API: 'API', DATASET: '数据集', FILE: '文件' };
export const PRICE_TYPE_LABEL: Record<string, string> = { FIXED: '固定价', NEGOTIABLE: '面议' };
export const HEAT_TAG_LABEL: Record<string, string> = { HOT: '热门', ACTIVE: '活跃', NEW: '新品' };
export const DEMAND_TYPE_LABEL: Record<string, string> = { PURCHASE: '数据采购', PROCESS: '数据加工', CONSULT: '方案咨询', INTEGRATE: '系统集成', OTHER: '其他' };
export const URGENCY_LABEL: Record<string, string> = { URGENT: '紧急', HIGH: '高', MEDIUM: '中', LOW: '低' };
export const DEMAND_STATUS_LABEL: Record<string, string> = { DRAFT: '草稿', UNCLAIMED: '待响应', FOLLOWING: '对接中', CLOSED: '已关闭' };
export const PARTNER_LEVEL_LABEL: Record<string, string> = { STRATEGIC: '战略伙伴', CORE: '核心伙伴', NORMAL: '合作伙伴' };
export const PARTNER_ROLE_LABEL: Record<string, string> = { SELLER: '卖方', SERVICE_PROVIDER: '服务商', BUYER: '买方' };
export const SUBJECT_TYPE_LABEL: Record<string, string> = { DATA_SERVICE: '数据服务商', DATA_TRADER: '数据商', THIRD_PARTY: '第三方机构', EXPERT: '专家' };
export const ORDER_STATUS_LABEL: Record<string, string> = { PAID: '已支付', FINISHED: '已完成', DELIVERED: '已交付', PENDING: '待支付', CLOSED: '已关闭' };
export const SECURITY_LEVEL_LABEL: Record<string, string> = { PUBLIC: '公开', INTERNAL: '内部', SENSITIVE: '敏感', CONFIDENTIAL: '机密' };
export const AUDIT_STATUS_LABEL: Record<string, string> = { UNSUBMITTED: '待提交', PENDING: '审核中', APPROVED: '已通过', REJECTED: '已驳回' };

export const UPDATE_FREQ_OPTIONS = ['实时', '每日', '每周', '每月', '每季度'];
export const PRODUCT_TYPE_OPTIONS = Object.entries(PRODUCT_TYPE_LABEL).map(([value, label]) => ({ value, label }));
export const RESOURCE_TYPE_OPTIONS = Object.entries(RESOURCE_TYPE_LABEL).map(([value, label]) => ({ value, label }));
export const DEMAND_TYPE_OPTIONS = Object.entries(DEMAND_TYPE_LABEL).map(([value, label]) => ({ value, label }));
export const URGENCY_OPTIONS = Object.entries(URGENCY_LABEL).map(([value, label]) => ({ value, label }));
export const PARTNER_LEVEL_OPTIONS = Object.entries(PARTNER_LEVEL_LABEL).map(([value, label]) => ({ value, label }));
export const PARTNER_ROLE_OPTIONS = Object.entries(PARTNER_ROLE_LABEL).map(([value, label]) => ({ value, label }));
export const SUBJECT_TYPE_OPTIONS = Object.entries(SUBJECT_TYPE_LABEL).map(([value, label]) => ({ value, label }));

export const label = (map: Record<string, string>, code?: string | null): string => (code ? map[code] || code : '—');

/** 子类型标签（按对象类型分流） */
export const subTypeLabel = (objType?: string, sub?: string | null) => label(objType === 'RESOURCE' ? RESOURCE_TYPE_LABEL : PRODUCT_TYPE_LABEL, sub);
