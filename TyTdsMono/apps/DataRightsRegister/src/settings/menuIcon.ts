/**
 * 标题：         menuIcon.ts
 * 功能：         前端菜单图标映射配置
 * 说明：         前端定义，不走后端；将 svg 放入 src/assets/icons/svg 后在此登记 path → 图标名；key 为菜单 path
 * 当前版本：     1.1
 * 创建信息：     Created on 2026-12-08（补充文件信息块；原文件未记录创建信息）
 * 修改记录：
 * 修改人：        沈鑫
 *   -  2026-12-08：新增 /logManage 日志管理菜单图标映射
 */
/**
 * 前端菜单图标配置（前端定义，不走后端）
 *
 * 维护方式：
 * 1. 将 svg 放到 src/assets/icons/svg/xxx.svg
 * 2. 在 MENU_ICON_MAP 里加一行：'path': 'xxx'
 * 3. svg 内 path 的 fill 须改为 currentColor（勿写死色值）
 *
 * key 为菜单 path（与后端返回的 route.path 一致，支持带/或不带/）
 */

export const MENU_ICON_MAP: Record<string, string> = {
  '/statisticalAnalysis': 'statisticalAnalysis',
  '/dataPropertyApproval': 'dataPropertyApproval',
  '/publicManage': 'publicManage',
  '/helpCenter': 'helpCenter',
  '/bannerManage': 'bannerManage',
  '/partnerManage': 'partnerManage',
  '/websiteManage': 'websiteManage',
  '/dataProperty-registration': 'dataProperty-registration',
  '/dataProperty-certificateManage': 'dataProperty-certificateManage',
  '/admin-certificateManage': 'dataProperty-certificateManage',
  '/dataProperty-myDispute': 'dataProperty-myDispute',
  '/adminCertificateManage': 'dataProperty-certificateManage',
  // 日志管理
  '/logManage': 'logManage'
};

export const resolveMenuIcon = (path?: string): string | undefined => {
  if (!path) {
    return undefined;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return MENU_ICON_MAP[normalized] ?? MENU_ICON_MAP[path];
};
