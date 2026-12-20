/**
 * 标题：      jumpToPlatformSso.ts
 * 功能：      门户已登录用户跳转目标平台（管理员入口 / 工作台 / 业务跳转共用）
 * 说明：      按环境字典匹配 dictLabel 后使用 dictValue 新窗口打开（不再 oauthOutbound）
 * 开发信息：   Created 2026-09-11
 * 修改记录：
 *   - 2026-09-24：运营管理平台对齐数据交易平台，走 jingdong_client_code SSO；
 *     redirect_uri 用字典原址（不拼 /oauthLoading）（修改人：郭旭东）
 *   - 2026-12-11：工作台等平台跳转取消 oauthOutbound，字典 dictValue 直开 (修改人：yaolei)
 */
import { ElMessage } from 'element-plus';
import { getAdminPlatformUrl, type AdminPlatformKey } from '@/config/adminPlatform';
import { getWorkbenchPlatformUrl, type PlatformDictKey, type WorkbenchPlatformKey } from '@/config/workbenchPlatform';

/** 管理员入口 key → 字典平台名 */
const ADMIN_KEY_TO_DICT_KEY: Record<AdminPlatformKey, PlatformDictKey> = {
  'data-trade': 'data-delivery',
  'trust-space': 'basic-support'
};

/**
 * 按字典平台名跳转（新窗口，dictValue）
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
  window.open(base, '_blank');
  return true;
};

/**
 * 工作台卡片跳转（数据交易 / 运营管理等）：环境字典取 dictValue 直开
 * @param key 工作台平台标识
 */
export const jumpToWorkbenchPlatformSso = async (key: WorkbenchPlatformKey): Promise<boolean> => {
  if (key === 'connector') {
    ElMessage.warning('未配置该平台跳转地址');
    return false;
  }
  const base = await getWorkbenchPlatformUrl(key);
  if (!base) {
    ElMessage.warning('未配置该平台跳转地址');
    return false;
  }
  window.open(base, '_blank');
  return true;
};

/**
 * 管理员入口跳转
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