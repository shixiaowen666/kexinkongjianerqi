/**
 * 标题：      adminEnd.ts
 * 功能：      管理端「端」识别工具：区分 行业空间端(/sx2/industry-space) 与 生态管理端(/sx2/eco-management)
 * 说明：      侧栏仅展示当前端菜单、顶栏「工作台」切换、面包屑根标题等均依赖本工具；
 *             与后端 sys_menu 根目录 path（space-admin / eco-admin）及 TsConstants.EndType 保持一致。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */

export type AdminEndCode = 'SPACE' | 'ECO';

export interface AdminEndMeta {
  code: AdminEndCode;
  /** 根路由路径（与 sys_menu 根目录 path 对应） */
  rootPath: string;
  /** 端名（面包屑根 / 工作台切换下拉） */
  title: string;
  /** 侧栏品牌块主标题（墨刀：行业空间运营平台 / 业务管理系统） */
  brand: string;
  /** 工作台路径 */
  workbenchPath: string;
  /** 进入该端所需的任一权限字符（用于顶栏切换按钮显隐） */
  anyPerms: string[];
}

export const ADMIN_ENDS: AdminEndMeta[] = [
  {
    code: 'SPACE',
    rootPath: '/sx2/industry-space',
    title: '行业空间端',
    brand: '行业空间运营平台',
    workbenchPath: '/sx2/industry-space/workbench',
    anyPerms: ['ts:workbench:list', 'ts:space:list', 'ts:shelf:list', 'ts:shelfAudit:list']
  },
  {
    code: 'ECO',
    rootPath: '/sx2/eco-management',
    title: '生态管理端',
    brand: '业务管理系统',
    workbenchPath: '/sx2/eco-management/workbench',
    anyPerms: ['ts:ecoWorkbench:list', 'ts:demand:list', 'ts:clue:list', 'ts:capability:list']
  }
];

/** 根据当前路径解析所属端；非管理端路径返回 undefined */
export const resolveAdminEnd = (path: string): AdminEndMeta | undefined => {
  return ADMIN_ENDS.find((e) => path === e.rootPath || path.startsWith(e.rootPath + '/'));
};

/** 当前用户可进入的端列表（superadmin / 含任一权限） */
export const accessibleAdminEnds = (permissions: string[]): AdminEndMeta[] => {
  if (permissions.includes('*:*:*')) return ADMIN_ENDS;
  return ADMIN_ENDS.filter((e) => e.anyPerms.some((p) => permissions.includes(p)));
};
