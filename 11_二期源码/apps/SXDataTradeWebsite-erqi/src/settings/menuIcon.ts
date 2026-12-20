/**
 * 标题：      menuIcon.ts
 * 功能：      管理端左侧菜单图标映射（前端定义，不走后端 sys_menu.icon）
 * 说明：      key 为菜单完整 path（小写比较），value 为 src/assets/icons/svg 下的文件名；
 *             未命中时回退到 sys_menu.icon。新增 svg 时 path 的 fill 须为 currentColor。
 * 当前版本：   2.0
 * 创建信息：   移植自一期 DataTradePlatform/src/settings/menuIcon.ts，改为二期菜单路径
 * 修改记录：
 *   - 2026-12-11：二期初始化（AI研发）
 */

export const MENU_ICON_MAP: Record<string, string> = {
  // 行业空间端
  '/space-admin/workbench': 'dashboard',
  '/space-admin/space': 'tree',
  '/space-admin/shelf': 'shopping',
  '/space-admin/reslib': 'documentation',
  '/space-admin/eco': 'peoples',
  '/space-admin/analysis': 'chart',
  // 生态管理端
  '/eco-admin/workbench': 'dashboard',
  '/eco-admin/demand': 'clipboard',
  '/eco-admin/support': 'tool',
  '/eco-admin/crm': 'money'
};

export const resolveMenuIcon = (path?: string): string | undefined => {
  if (!path) {
    return undefined;
  }
  const p = (path.startsWith('/') ? path : `/${path}`).toLowerCase();
  const key = Object.keys(MENU_ICON_MAP).find((k) => {
    const kLower = k.toLowerCase();
    return p === kLower || p === `${kLower}/index`;
  });
  return key ? MENU_ICON_MAP[key] : undefined;
};
