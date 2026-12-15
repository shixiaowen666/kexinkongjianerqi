<!--
  标题：         Sidebar/index.vue
  功能：         管理端左侧主导航（行业空间端 / 生态管理端共用）—— 墨刀稿深色扁平分组式
  说明：         阶段 2 改版（2026-12-13）：不再使用可折叠树。把当前端根目录下的菜单扁平化为
                 「分组标题（一、二、三…）+ 条目」两层：目录(M)→分组标题；页面(C)→条目；根下直挂的页面（工作台）归入「工作台」分组。
                 激活项整行 #409eff 高亮；侧栏自顶到底 215px（折叠 56px，仅图标）。
                 菜单数据来自 permissionStore.getSidebarRoutes()，仅展示当前端（/space-admin 或 /eco-admin）。
                 参考：_materials/ui/modao/space/012_P06-上下架审批.png、eco/053_P01-工作台.png
  当前版本：     3.0
  修改记录：
    - 2026-12-11：二期初始化（AI研发）
    - 2026-12-13：阶段 2 UI 改版，重写为深色扁平分组（架构师）
-->
<template>
  <div class="sidebar-container" :class="{ 'is-collapsed': isCollapse }">
    <logo :collapse="isCollapse" />
    <el-scrollbar wrap-class="scrollbar-wrapper">
      <el-menu :default-active="activeMenu" :collapse="isCollapse" :collapse-transition="false" mode="vertical" class="ts-side-menu">
        <template v-for="group in groups" :key="group.key">
          <div v-if="!isCollapse" class="ts-side-group">{{ group.title }}</div>
          <app-link v-for="item in group.items" :key="item.path" :to="item.path">
            <el-menu-item :index="item.path" class="ts-side-item">
              <svg-icon v-if="item.icon" :icon-class="item.icon" class="ts-side-item__icon" />
              <span v-else class="ts-side-item__dot" />
              <template #title><span class="menu-title">{{ item.title }}</span></template>
            </el-menu-item>
          </app-link>
        </template>
      </el-menu>
    </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
import Logo from './Logo.vue';
import AppLink from './Link.vue';
import { useAppStore } from '@/store/modules/app';
import { usePermissionStore } from '@/store/modules/permission';
import { RouteRecordRaw } from 'vue-router';
import { resolveAdminEnd } from '@/utils/trustspace/adminEnd';
import { getNormalPath } from '@/utils/ruoyi';

interface SideItem {
  path: string;
  title: string;
  icon?: string;
}
interface SideGroup {
  key: string;
  title: string;
  items: SideItem[];
}

const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

const route = useRoute();
const appStore = useAppStore();
const permissionStore = usePermissionStore();

const isCollapse = computed(() => !appStore.sidebar.opened);

/** 当前端根目录下的一级菜单 */
const endChildren = computed<{ root: string; children: RouteRecordRaw[] }>(() => {
  const end = resolveAdminEnd(route.path);
  const all = permissionStore.getSidebarRoutes();
  if (!end) return { root: '', children: all };
  const root = all.find((r) => r.path === end.rootPath);
  return { root: end.rootPath, children: root?.children || [] };
});

const joinPath = (base: string, p: string) => (p.startsWith('/') ? p : getNormalPath(`${base}/${p}`));

/**
 * 扁平化：
 *  - 根下直挂的页面（如 workbench）→ 归入第一组「工作台」（无编号）
 *  - 目录 → 一组，标题「一、xxx」，其下可见页面为条目（更深层级一并提升到本组）
 */
const groups = computed<SideGroup[]>(() => {
  const { root, children } = endChildren.value;
  const out: SideGroup[] = [];
  const topItems: SideItem[] = [];
  const collect = (nodes: RouteRecordRaw[] | undefined, base: string, into: SideItem[]) => {
    (nodes || []).forEach((n) => {
      if (n.hidden) return;
      const full = joinPath(base, n.path);
      if (n.children?.length && n.children.some((c) => !c.hidden)) {
        collect(n.children, full, into);
      } else {
        into.push({ path: full, title: (n.meta?.title as string) || n.name?.toString() || n.path });
      }
    });
  };
  let idx = 0;
  children.forEach((c) => {
    if (c.hidden) return;
    const full = joinPath(root, c.path);
    const visibleKids = (c.children || []).filter((k) => !k.hidden);
    if (!visibleKids.length) {
      topItems.push({ path: full, title: (c.meta?.title as string) || c.path, icon: 'dashboard' });
      return;
    }
    const items: SideItem[] = [];
    collect(c.children, full, items);
    if (!items.length) return;
    out.push({ key: full, title: `${CN_NUM[idx] || idx + 1}、${(c.meta?.title as string) || c.path}`, items });
    idx += 1;
  });
  if (topItems.length) out.unshift({ key: '__top', title: '工作台', items: topItems.map((t, i) => ({ ...t, title: i === 0 ? '首页' : t.title })) });
  return out;
});

const activeMenu = computed(() => {
  const { meta, path, query } = route;
  if (typeof query.activeMenu === 'string') return query.activeMenu;
  if (meta.activeMenu) return meta.activeMenu as string;
  return path;
});
</script>
