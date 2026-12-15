/**
 * 标题：      adminPlatform.ts
 * 功能：      管理员入口平台跳转地址
 * 说明：      与工作台一致，按 dev/test 字典解析
 * 开发信息：   2026-09-11 改为字典驱动
 * 修改记录：
 *   - 2026-09-11：管理员入口改为读取平台地址字典，去除硬编码
 *   - 2026-09-11：基础支撑平台映射字典名称 basic-support
 */
import { getWorkbenchPlatformUrl } from './workbenchPlatform';

export type AdminPlatformKey = 'data-trade' | 'trust-space';

export { isCustomerEnv, isProductionEnv, getPlatformDictType } from './env';

/**
 * 获取管理员入口平台跳转地址
 * - data-trade（数据交付平台）→ 字典 data-delivery
 * - trust-space（基础支撑平台）→ 字典 basic-support
 */
export async function getAdminPlatformUrl(key: AdminPlatformKey): Promise<string | undefined> {
  if (key === 'data-trade') {
    return getWorkbenchPlatformUrl('data-delivery');
  }

  if (key === 'trust-space') {
    return getWorkbenchPlatformUrl('basic-support');
  }

  return undefined;
}
