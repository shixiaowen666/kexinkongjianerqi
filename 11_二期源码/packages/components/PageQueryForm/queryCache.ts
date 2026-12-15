/*
 * 标题：      PageQueryForm/queryCache.ts
 * 功能：      列表查询条件 sessionStorage 缓存的 key 约定与切菜单清理
 * 说明：      与 PageQueryForm 组件共用前缀；路由守卫按 meta.activeMenu 判断是否同一业务流
 * 当前版本：   1.0
 * 开发信息：   Created by 郭旭东 2026-09-15
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      初版：前缀、menuKey 解析、切菜单清缓存（列表↔详情同 activeMenu 保留）
 *                 clearPageQueryCacheOnMenuSwitch 返回 boolean，便于守卫同步踢 keep-alive
 *                 导出 QUERY_CACHE_EXPANDED_KEY，与查询条件同 key 缓存展开/收起
 */

/** sessionStorage 查询条件缓存 key 前缀 */
export const PAGE_QUERY_CACHE_KEY_PREFIX = 'pqf:query:'

/** 与字段值同存于一份 JSON 内的展开态保留键（非业务字段） */
export const QUERY_CACHE_EXPANDED_KEY = '__expanded'

/** 路由上用于识别业务流的最小字段 */
export interface PageQueryCacheRouteLike {
  path: string
  meta?: {
    activeMenu?: unknown
    [key: string]: unknown
  }
  matched?: { length: number }
}

/**
 * 拼完整 sessionStorage key
 * @param cacheKey 业务 key（通常为列表 route.path 或自定义 queryCacheKey）
 */
export function buildPageQueryCacheStorageKey(cacheKey: string): string {
  return `${PAGE_QUERY_CACHE_KEY_PREFIX}${cacheKey}`
}

/**
 * 解析路由所属菜单/业务流 key：优先 meta.activeMenu，否则 path
 * 详情页一般配置 activeMenu 指向列表，从而与列表视为同一业务流
 */
export function resolvePageQueryMenuKey(route: PageQueryCacheRouteLike): string {
  const active = route.meta?.activeMenu
  if (typeof active === 'string' && active.trim()) {
    return active.trim()
  }
  return route.path
}

/**
 * 按业务 key 删除一条查询条件缓存
 */
export function removePageQueryCache(cacheKey: string): void {
  if (!cacheKey || typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.removeItem(buildPageQueryCacheStorageKey(cacheKey))
  } catch {
    // 隐私模式等失败时忽略
  }
}

/**
 * 切菜单时清除离开页对应的查询缓存。
 * 同一业务流（from/to 的 activeMenu||path 相同，如列表↔详情）不清；首次进入（from 无 matched）不清。
 * @returns 是否已执行清理（供路由守卫同步踢掉 keep-alive）
 */
export function clearPageQueryCacheOnMenuSwitch(
  to: PageQueryCacheRouteLike,
  from: PageQueryCacheRouteLike
): boolean {
  if (!from?.path || from.path === to.path) return false
  if (from.matched && from.matched.length === 0) return false

  const fromMenu = resolvePageQueryMenuKey(from)
  const toMenu = resolvePageQueryMenuKey(to)
  if (fromMenu === toMenu) return false

  removePageQueryCache(fromMenu)
  // 离开详情等子页时 path ≠ menuKey，顺带清 path 上可能存在的缓存（兜底）
  if (from.path !== fromMenu) {
    removePageQueryCache(from.path)
  }
  return true
}
