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
 * key 为菜单path
 */

export const MENU_ICON_MAP: Record<string, string> = {
  // 买方
  '/userOrderManage': 'user_dd',
  '/userContractManage': 'user_ht',
  '/productManage': 'user_cp',
  '/userDemandManage': 'user_xq',
  '/userConsultingService': 'user_zx',
  '/userEvaluateManage': 'user_pj',
  '/favoriteManage': 'user_sc',
  '/userBillManage': 'user_zd',
  '/userMyIdentity': 'user_sf',
  '/userHandler': 'zzh',
  // 卖方
  '/listingManagement': 'mer_sj',
  '/merOrderManage': 'user_dd',
  '/contractManage': 'user_ht',
  '/merEvaluateManage': 'user_pj',
  '/merConsultingService': 'user_zx',
  '/merDemandManage': 'user_xq',
  '/merBillManage': 'user_zd',
  '/merchantexperiencecenter': 'tyzx',
  // 平台方
  '/dataTradeAudit': 'tra_sh',
  '/dataProduct': 'tra_sj',
  '/traOrderManage': 'user_dd',
  '/dataContract': 'user_ht',
  '/infoNewManage': 'tra_xw',
  '/traConsultingService': 'user_zx',
  '/traDemandManage': 'tra_xq',
  '/specialZone': 'tra_zq',
  '/traEvaluateManage': 'user_pj',
  '/statisticalManagement': 'tra_tj',
  '/experiencecenter': 'tra_ty',
  '/tenantoperations': 'tra_zh',
  '/drivenoperations': 'tra_ss',
  '/userpersona': 'tra_yh',
  '/websiteManage': 'websiteManage',
  // 日志管理
  '/logManage': 'logManage'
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
