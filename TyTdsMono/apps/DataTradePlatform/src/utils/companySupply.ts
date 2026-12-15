/**
 * 标题：      companySupply.ts
 * 功能：      企业基础信息待补充校验 + 企业认证向导补充模式路由
 * 说明：
 *   登录后调用 GET /data-trade/companyAuthApply/needSupply，判断当前用户是否存在
 *   未填写的企业基础信息必填项：
 *   - true：需要补充，由登录页弹窗提示并强制跳转企业认证向导（补充模式）重新填写信息并认证
 *   - false：无需补充，正常进入系统
 *
 *   补充模式（增量）：以 route query 标记（supplyMode=1&applyId=xxx）进入
 *   /accountVerification/enterpriseEntityVerification，向导页识别后：
 *   - 隐藏「取消」按钮
 *   - 第 2 步回显已存在的企业基础信息
 *   - 第 3 步材料展示与正常模式一致，提交改调 POST /companyAuthApply/supplyAuthInfo（入参=注册入参+applyId）
 *   - 补充完成前：路由守卫强制停留在本页，其他路由一律拦回（needsCompanySupply）
 *
 *   接口异常时不抛错，按「无需补充」处理，避免后端不可用时无法登录。
 */
import { getCompanyAuthNeedSupply } from '@/api/userCenter/myIdentity';
import { useUserStore } from '@/store/modules/user';
import { ENTERPRISE_VERIFICATION_PATH } from '@/store/modules/subjectIdentity';
import type { RouteLocationRaw } from 'vue-router';

/** 企业信息补充页（个人中心） */
export const COMPANY_SUPPLY_PATH = '/user/profile';

/** 提供方（卖方）身份信息补充页 */
export const PROVIDER_SUPPLY_PATH = '/userMyIdentity/companyEdit';

/** 使用方（买方）身份信息补充页 */
export const CONSUMER_SUPPLY_PATH = '/userMyIdentity/edit';

/** 补充模式 query 标记名 */
export const COMPANY_SUPPLY_MODE_QUERY = 'supplyMode';

/** 补充模式 query 标记值 */
export const COMPANY_SUPPLY_MODE_FLAG = '1';

/** 补充模式携带 applyId 的 query 名 */
export const COMPANY_SUPPLY_APPLY_ID_QUERY = 'applyId';

/** 企业基础信息补充校验结果 */
export interface CompanySupplyCheckResult {
  /** true-需要补充 false-无需补充或接口未返回有效数据 */
  needSupply: boolean;
  /** 待补充申请主表 apply_id（needSupply 为 true 时可能有值） */
  applyId?: string | number;
}

/**
 * 校验当前登录用户的企业基础信息是否完善
 * @returns needSupply：true-需要补充；applyId：待补充申请主表 apply_id
 */
export const checkCompanyInfoNeedSupply = async (): Promise<CompanySupplyCheckResult> => {
  try {
    const res = await getCompanyAuthNeedSupply();
    const data = res?.data;
    return {
      // TODO: 补充信息测试
      // needSupply: true,
      needSupply: data?.needSupply === true,
      applyId: data?.applyId
    };
  } catch {
    return { needSupply: false };
  }
};

/**
 * 构建企业认证向导补充模式路由（统一跳企业认证页，不再区分提供方/使用方）
 * 返回对象形式路由，便于守卫中 next({ ...route, replace: true }) 展开
 * @param applyId 待补充申请主表 apply_id，随 query 携带供提交 supplyAuthInfo 使用
 */
export const buildCompanySupplyRoute = (applyId?: string | number): Exclude<RouteLocationRaw, string> => {
  const query: Record<string, string> = {
    [COMPANY_SUPPLY_MODE_QUERY]: COMPANY_SUPPLY_MODE_FLAG
  };
  if (applyId !== undefined && applyId !== null && applyId !== '') {
    query[COMPANY_SUPPLY_APPLY_ID_QUERY] = String(applyId);
  }
  return {
    path: ENTERPRISE_VERIFICATION_PATH,
    query
  };
};

/**
 * 判断当前路由是否处于企业信息补充模式（supplyMode=1）
 * 供向导页与路由守卫放行判定复用
 */
export const isCompanySupplyMode = (route: { path?: string; query?: Record<string, unknown> }): boolean => {
  const flag = route?.query?.[COMPANY_SUPPLY_MODE_QUERY];
  return flag === COMPANY_SUPPLY_MODE_FLAG;
};

/**
 * 当前登录用户是否为提供方（卖方）
 * 与 request.ts 的 Client-Role 判定一致：MerchantUser / Macilitator 按卖方处理
 */
export const isProviderUser = (): boolean => {
  const roles = useUserStore().roles || [];
  return roles.includes('MerchantUser') || roles.includes('Macilitator');
};

/**
 * 当前登录用户是否为使用方（买方）
 */
export const isConsumerUser = (): boolean => {
  return (useUserStore().roles || []).includes('BuyerUser');
};

/**
 * 解析身份信息补充页路径
 *
 * | 用户身份 | 跳转页面                     |
 * |----------|------------------------------|
 * | 提供方   | /userMyIdentity/companyEdit  |
 * | 使用方   | /userMyIdentity/edit         |
 * | 其他     | /user/profile                |
 *
 * 需在 userStore.getInfo() 之后调用，否则 roles 尚未同步。
 */
export const resolveCompanySupplyPath = (): string => {
  if (isProviderUser()) {
    return PROVIDER_SUPPLY_PATH;
  }
  if (isConsumerUser()) {
    return CONSUMER_SUPPLY_PATH;
  }
  return COMPANY_SUPPLY_PATH;
};
