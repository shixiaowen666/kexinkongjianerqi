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
  '/adminCertificateManage': 'dataProperty-certificateManage'
};

export const resolveMenuIcon = (path?: string): string | undefined => {
  if (!path) {
    return undefined;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return MENU_ICON_MAP[normalized] ?? MENU_ICON_MAP[path];
};
