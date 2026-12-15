/**
 * 标题：      jumpToWorkbenchPlatformSso.ts
 * 功能：      工作台已登录用户 SSO 跳转门户 / 运营管理 / 产权登记 / 数据交付
 * 说明：      oauthOutbound → 目标回调；无 client_code 或失败时降级直开地址
 *            与数据交易平台 jumpToWorkbenchPlatformSso 保持一致
 * 开发信息：   Created by 郭旭东 2026-09-14
 * 修改记录：
 *   - 2026-09-22：运营管理平台补齐 oauthOutbound（jingdong_client_code），与其他平台跳转一致
 *   - 2026-09-22：运营管理平台 redirect_uri 使用字典原址，不拼接 /oauthLoading
 */
import { ElMessage } from 'element-plus';
import { oauthOutbound } from '@/api/oauth';
import { getWorkbenchPlatformUrl, type WorkbenchPlatformKey } from '@/config/workbenchPlatform';

/** 工作台平台 → 出站 SSO client_code */
const PLATFORM_OAUTH_CLIENT_CODE_MAP: Partial<Record<WorkbenchPlatformKey, string>> = {
  portal: 'trustspace_portal_client_code',
  operation: 'jingdong_client_code',
  'rights-register': 'trustspace_cq_platform_client_code',
  payment: 'trustspace_dd_platform_client_code'
};

/** 去掉尾部斜杠，便于拼接路径 */
const normalizeOrigin = (url: string): string => url.replace(/\/+$/, '');

/**
 * 解析出站 SSO 的 redirect_uri
 * - 运营管理平台：字典地址原样作为回调（不拼 /oauthLoading）
 * - 其余平台：{origin}/oauthLoading
 */
const resolveRedirectUri = (key: WorkbenchPlatformKey, base: string): string => {
  if (key === 'operation') {
    return base;
  }
  return `${normalizeOrigin(base)}/oauthLoading`;
};

/**
 * 工作台确认后跳转目标平台（已登录走 SSO，否则直开）
 * @param key 工作台平台标识
 * @returns true 已发起跳转；false 未能跳转
 */
export const jumpToWorkbenchPlatformSso = async (key: WorkbenchPlatformKey): Promise<boolean> => {
  const base = await getWorkbenchPlatformUrl(key);
  if (!base) {
    ElMessage.warning('该平台暂未配置跳转地址');
    return false;
  }

  const clientCode = PLATFORM_OAUTH_CLIENT_CODE_MAP[key];
  if (!clientCode) {
    window.open(base, '_blank');
    return true;
  }

  const redirectUri = resolveRedirectUri(key, base);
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
    console.error('工作台 SSO 跳转失败，降级直开目标平台:', error);
    ElMessage.warning(error?.message || error?.msg || '单点登录失败，已为您打开目标平台');
    window.open(base, '_blank');
    return true;
  }
};
