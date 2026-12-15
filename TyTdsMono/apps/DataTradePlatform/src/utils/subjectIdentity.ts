/**
 * 标题：      subjectIdentity.ts
 * 功能：      主体身份认证相关判断与分流
 * 说明：
 *   登录成功 / 路由守卫中，先调用 GET /user/status 同步 enrollType，再决定：
 *   - enrollType = 0：正常业务账号，可加载 getRouters 动态菜单
 *   - enrollType = 1/2/3：认证账号，仅允许访问 /accountVerification/**，且不请求 getRouters
 *
 *   认证账号若提前调用 getRouters，后端常返回空菜单，前端会兜底到 /401，
 *   路由守卫再次触发 getRouters，形成循环请求。
 * 开发信息：   Created by 郭旭东 2026-07-01
 */
import { getUserVerificationStatus } from '@/api/accountVerification';
import { buildCompanySupplyRoute, checkCompanyInfoNeedSupply, isCompanySupplyMode } from '@/utils/companySupply';
import { ENROLL_TYPE, isVerificationEnrollType } from '@/api/accountVerification/types';
import {
  useSubjectIdentityStore,
  ACCOUNT_VERIFICATION_PATH,
  VERIFICATION_APPROVAL_STATUS_PATH,
  VERIFICATION_PLACEHOLDER_PATH,
  INDIVIDUAL_VERIFICATION_PATH,
  ENTERPRISE_VERIFICATION_PATH
} from '@/store/modules/subjectIdentity';
import type { NavigationGuardNext, RouteLocationNormalized, RouteLocationRaw } from 'vue-router';

/** 是不是账号核验相关页面（这类页面未认证也能进） */
export const isAccountVerificationRoute = (path: string): boolean => {
  return path === ACCOUNT_VERIFICATION_PATH || path.startsWith(`${ACCOUNT_VERIFICATION_PATH}/`);
};

/** 是否为审批节点页（enrollType 1/3 固定展示此页） */
export const isApprovalStatusRoute = (path: string): boolean => {
  return path === VERIFICATION_APPROVAL_STATUS_PATH;
};

/** 是否为认证向导页（个人/企业分步表单） */
export const isVerificationWizardRoute = (path: string): boolean => {
  return path === INDIVIDUAL_VERIFICATION_PATH || path === ENTERPRISE_VERIFICATION_PATH;
};

/** 是否为个人/企业认证选择页 */
export const isVerificationPlaceholderRoute = (path: string): boolean => {
  return path === VERIFICATION_PLACEHOLDER_PATH;
};

/**
 * 企业信息补充模式（登录后 needSupply 强制补充）访问企业认证向导页
 * 该场景下用户为正常账号（enrollType=0），不应被 redirectAwayFromVerification 踢出认证页
 */
export const isCompanySupplyVerificationAccess = (to: { path?: string; query?: Record<string, unknown> }): boolean => {
  return to?.path === ENTERPRISE_VERIFICATION_PATH && isCompanySupplyMode(to);
};

/**
 * enrollType 为 1（审核中）或 3（驳回）时，应展示审批节点页
 * 对应组件：approvalStatus/index.vue + ProgressSteps
 */
export const needsApprovalStatusPage = (): boolean => {
  const subjectStore = useSubjectIdentityStore();
  if (!subjectStore.statusLoaded) {
    return false;
  }
  return subjectStore.enrollType === ENROLL_TYPE.PENDING || subjectStore.enrollType === ENROLL_TYPE.REJECTED;
};

/**
 * 同步服务端用户认证状态（GET /user/status）
 *
 * 调用时机：
 * - login.vue：getInfo 之后、决定是否加载业务路由之前
 * - permission.ts：路由守卫中，用户信息已存在但 statusLoaded 为 false 时
 *
 * 成功后写入 subjectIdentity store 的 enrollType，供后续分流使用。
 * 失败时不抛错，statusLoaded 保持 false，后续按正常账号处理。
 */
export const syncSubjectIdentityStatus = async (): Promise<void> => {
  const subjectStore = useSubjectIdentityStore();
  try {
    const { data } = await getUserVerificationStatus();
    subjectStore.applyUserStatus(data);
  } catch {
    // 仅以 /user/status 为准，不再使用 roles 兜底
  }
  // 正常账号才需校验企业基础信息是否待补充（认证账号走认证流程，不重复拦截）
  if (!needsAccountVerification()) {
    await syncCompanySupplyRequirement();
  }
};

/**
 * 同步企业基础信息待补充状态（GET /companyAuthApply/needSupply）
 * 接口异常时 checkCompanyInfoNeedSupply 兜底为「无需补充」，避免后端不可用时无法进入系统
 */
const syncCompanySupplyRequirement = async (): Promise<void> => {
  const result = await checkCompanyInfoNeedSupply();
  useSubjectIdentityStore().applyCompanySupplyRequirement(result);
};

/**
 * 当前用户是否属于「认证账号」
 *
 * 唯一依据：GET /user/status 已加载且 enrollType 为 1/2/3。
 * - 1 审核中 / 2 未认证 / 3 驳回 → true
 * - 0 审批通过 → false
 * - 接口未加载或请求失败 → false（按正常账号处理，等待下次 sync）
 */
export const needsAccountVerification = (): boolean => {
  const subjectStore = useSubjectIdentityStore();

  if (!subjectStore.statusLoaded) {
    return false;
  }

  return isVerificationEnrollType(subjectStore.enrollType);
};

/**
 * 当前登录用户是否需要强制补充企业基础信息（GET /companyAuthApply/needSupply 返回 true）
 *
 * - 未同步过 needSupply 时返回 false（接口慢/失败不误拦正常页面）
 * - 补充提交成功后由 clearCompanySupplyRequirement 本地放行，不再拦截
 */
export const needsCompanySupply = (): boolean => {
  const subjectStore = useSubjectIdentityStore();
  if (!subjectStore.companySupplyChecked) {
    return false;
  }
  return subjectStore.needCompanySupply === true;
};

/**
 * 补充模式强制跳转目标：企业认证向导（supplyMode=1），随 query 携带 applyId
 * 供 login.vue 引导与 permission.ts 拦截回跳复用
 */
export const resolveCompanySupplyRoute = () => buildCompanySupplyRoute(useSubjectIdentityStore().companySupplyApplyId);

/**
 * 是否应加载业务动态路由（GET /system/menu/getRouters）
 *
 * 认证账号返回 false，避免：
 * 1. 请求空菜单
 * 2. resolvePostLoginPath 兜底到 /401
 * 3. needsRouteRecovery 反复触发 ensureDynamicRoutes → 循环调用 getRouters
 *
 * 认证页路由已在 router/index.ts constantRoutes 中静态注册，不依赖 getRouters。
 */
export const shouldLoadBusinessRoutes = (): boolean => {
  return !needsAccountVerification();
};

/**
 * 根据 enrollType 解析认证账号登录后应进入的页面
 *
 * | enrollType | 含义     | 目标页面                                      |
 * |------------|----------|-----------------------------------------------|
 * | 0          | 审批通过 | 不走此函数，进入正常业务逻辑                    |
 * | 1          | 审核中   | approvalStatus?approvalStatus=pending         |
 * | 2          | 未认证   | placeholder（选择个人/企业认证）                |
 * | 3          | 驳回     | approvalStatus?approvalStatus=rejected        |
 */
export const resolveAccountVerificationRoute = (): Exclude<RouteLocationRaw, string> => {
  const enrollType = useSubjectIdentityStore().enrollType;

  if (enrollType === ENROLL_TYPE.PENDING) {
    return {
      path: VERIFICATION_APPROVAL_STATUS_PATH,
      query: { approvalStatus: 'pending' }
    };
  }

  if (enrollType === ENROLL_TYPE.REJECTED) {
    return {
      path: VERIFICATION_APPROVAL_STATUS_PATH,
      query: { approvalStatus: 'rejected' }
    };
  }

  return { path: VERIFICATION_PLACEHOLDER_PATH };
};

/**
 * 认证账号在路由守卫中的统一导航
 *
 * - enrollType 1/3 → 仅允许 /accountVerification/approvalStatus（审批节点页）
 * - 用户在审批页点击「重新认证」后 allowVerificationWizard=true →
 *   临时放行个人/企业向导，以及向导「取消」后回到的 placeholder 选择页
 * - enrollType 2   → 允许 /accountVerification/**（placeholder、认证向导等）
 *
 * @returns true 表示已调用 next()，守卫应 return
 */
export const handleVerificationAccountNavigation = (
  to: Pick<RouteLocationNormalized, 'path' | 'fullPath' | 'query' | 'hash' | 'params' | 'name'>,
  next: NavigationGuardNext,
  options?: { recordPending?: boolean }
): boolean => {
  const recordPending = options?.recordPending ?? true;
  const verificationRoute = resolveAccountVerificationRoute();
  const subjectStore = useSubjectIdentityStore();

  if (needsApprovalStatusPage()) {
    // 仅由审批页「重新认证」显式打开：向导填表 + 取消后的类型选择页
    if (subjectStore.allowVerificationWizard && (isVerificationWizardRoute(to.path) || isVerificationPlaceholderRoute(to.path))) {
      next();
      return true;
    }
    if (!isApprovalStatusRoute(to.path)) {
      if (recordPending) {
        useSubjectIdentityStore().setPendingRoute(to);
      }
      next({ ...verificationRoute, replace: true });
      return true;
    }
    next();
    return true;
  }

  if (!isAccountVerificationRoute(to.path)) {
    if (recordPending) {
      useSubjectIdentityStore().setPendingRoute(to);
    }
    next({ ...verificationRoute, replace: true });
    return true;
  }

  next();
  return true;
};
