/**
 * 前端菜单图标配置（前端定义，不走后端）
 *
 * 维护方式：
 * 1. 将 svg 放到 src/assets/icons/svg/xxx.svg
 * 2. 在 MENU_ICON_MAP 里加一行：'path': 'xxx'
 * 3. svg 内 path 的 fill 须改为 currentColor（勿写死色值）
 *
 * key 为菜单 path（须与后台菜单路由地址一致）
 */

export const MENU_ICON_MAP: Record<string, string> = {
  '/index': 'sy',
  /** 统计分析 */
  '/statisticsIndex': 'statistics',
  /** 交付订单管理 */
  '/deliveryOrder': 'deliveryOrderManage',
  '/deliveryOrderManage': 'deliveryOrderManage',
  /** 交付存证 */
  '/deliveryEvidence': 'deliveryEvidence',
  /** 日志管理 */
  '/logManage': 'logManage'
};

export const resolveMenuIcon = (path?: string): string | undefined => {
  if (!path) {
    return undefined;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return MENU_ICON_MAP[normalized] ?? MENU_ICON_MAP[path];
};
