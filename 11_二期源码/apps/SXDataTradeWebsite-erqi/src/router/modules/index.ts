/**
 * 标题：      router/modules/index.ts
 * 功能：      路由模块自动注册：收集本目录下所有 *.ts（本文件除外）默认导出的路由数组
 * 说明：      每个模块文件 `export default RouteRecordRaw[]`；Worker 新增路由只需在本目录新增文件，
 *             不得修改 router/index.ts。按文件名排序保证注册顺序稳定。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import type { RouteRecordRaw } from 'vue-router';

const files = import.meta.glob<{ default: RouteRecordRaw[] }>('./*.ts', { eager: true });

export const moduleRoutes: RouteRecordRaw[] = Object.keys(files)
  .filter((k) => !k.endsWith('/index.ts'))
  .sort()
  .flatMap((k) => files[k].default || []);
