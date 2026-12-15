/**
 * 标题：      jumpToPlatformSso.ts
 * 功能：      门户已登录用户 SSO 跳转目标平台（管理员入口 / 工作台 / 业务跳转共用）
 * 说明：      oauthOutbound → 目标回调；失败降级直开地址
 * 开发信息：   Created 2026-09-11
 * 修改记录：
 *   - 2026-09-24：运营管理平台对齐数据交易平台，走 jingdong_client_code SSO；
 *     redirect_uri 用字典原址（不拼 /oauthLoading）（修改人：郭旭东）
 */
import { ElMessage } from 'element-plus';
import { oauthOutbound } from '@/api/oauth';
import { getAdminPlatformUrl, type AdminPlatformKey } from '@/config/adminPlatform';
import { getWorkbenchPlatformUrl, type PlatformDictKey, type WorkbenchPlatformKey } from '@/config/workbenchPlatform';
import { getToken } from '@/utils/auth';

/** 目标平台字典名 → 出站 oauth client_code */
const PLATFORM_OAUTH_CLIENT_CODE_MAP: Partial<Record<PlatformDictKey, string>> = {
  'data-trade': 'trustspace_business_client_code',
  'data-trade-portal': 'trustspace_portal_client_code',
  'data-delivery': 'trustspace_dd_platform_client_code',
  registration: 'trustspace_cq_platform_client_code',
  'basic-support': 'trustspace_bs_platform_client_code',
  /** 运营管理平台（京东），与数据交易平台 jumpToWorkbenchPlatformSso 一致 */
  'jd-operation': 'jingdong_client_code'
};

/** 管理员入口 key → 字典平台名 */
const ADMIN_KEY_TO_DICT_KEY: Record<AdminPlatformKey, PlatformDictKey> = {
  'data-trade': 'data-delivery',
  'trust-space': 'basic-support'
};

/** 工作台内部 key → 字典平台名（仅需 SSO 的项） */
const WORKBENCH_KEY_TO_DICT_KEY: Partial<Record<WorkbenchPlatformKey, PlatformDictKey>> = {
  operation: 'jd-operation'
};

const normalizeOrigin = (url: string): string => url.replace(/\/+$/, '');

/**
 * 解析出站 SSO 的 redirect_uri
 * - 运营管理平台：字典地址原样作为回调（不拼 /oauthLoading）
 * - 其余平台：{origin}/oauthLoading
 */
const resolveRedirectUri = (dictKey: PlatformDictKey, base: string): string => {
  if (dictKey === 'jd-operation') {
    return base;
  }
  return `${normalizeOrigin(base)}/oauthLoading`;
};

/**
 * 按字典平台名 SSO 跳转（新窗口）
 * @param dictKey 字典平台名称
 * @param baseUrl 可选，已解析的目标根地址
 */
export const jumpToPlatformSsoByDictKey = async (
  dictKey: PlatformDictKey,
  baseUrl?: string
): Promise<boolean> => {
  const base = baseUrl || (await getWorkbenchPlatformUrl(dictKey));
  if (!base) {
    ElMessage.warning('未配置该平台跳转地址');
    return false;
  }

  if (!getToken()) {
    window.open(base, '_blank');
    return true;
  }

  const clientCode = PLATFORM_OAUTH_CLIENT_CODE_MAP[dictKey];
  if (!clientCode) {
    window.open(base, '_blank');
    return true;
  }

  const redirectUri = resolveRedirectUri(dictKey, base);
  try {
    const res = await oauthOutbound({
      client_code: clientCode,
      redirect_uri: redirectUri,
      state: String(Date.now())
    });
    const redirectUrl = res?.data?.redirect_url;
    if (!redirectUrl) {
      throw new Error(res?.msg || '获取跳转地址失败');
    }
    window.open(redirectUrl, '_blank');
    return true;
  } catch (error: any) {
    console.error('门户 SSO 跳转失败，降级直开目标平台:', error);
    ElMessage.warning(error?.message || error?.msg || '单点登录失败，已为您打开目标平台');
    window.open(base, '_blank');
    return true;
  }
};

/**
 * 工作台卡片 SSO 跳转（运营管理等，对齐数据交易平台）
 * @param key 工作台平台标识
 */
export const jumpToWorkbenchPlatformSso = async (key: WorkbenchPlatformKey): Promise<boolean> => {
  const dictKey = WORKBENCH_KEY_TO_DICT_KEY[key];
  if (!dictKey) {
    ElMessage.warning('未配置该平台跳转地址');
    return false;
  }
  return jumpToPlatformSsoByDictKey(dictKey);
};

/**
 * 管理员入口 SSO 跳转
 * - data-trade → 数据交付
 * - trust-space → 基础支撑
 */
export const jumpToAdminPlatformSso = async (key: AdminPlatformKey): Promise<boolean> => {
  const dictKey = ADMIN_KEY_TO_DICT_KEY[key];
  if (!dictKey) {
    ElMessage.warning('未配置该平台跳转地址');
    return false;
  }
  const base = await getAdminPlatformUrl(key);
  return jumpToPlatformSsoByDictKey(dictKey, base);
};
