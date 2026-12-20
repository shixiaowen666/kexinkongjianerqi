<!--
  标题：         SpacePortalHeader.vue
  功能：         子空间门户头部：空间 Logo/标题 + 栏目导航 + 右侧「登录 / 用户」
  说明：         栏目来自门户公开配置 GET /trustspace/portal/{slug}/config 的 columns（P04 维护开关与排序），为空时回退默认 6 栏目；
                 已登录用户显示头像 + 昵称下拉（工作台 / 退出），未登录显示「登录」。
                 【阶段 2 UI】严格按《门户UI.zip》顶栏视觉：白底 70px、底边 1px #e0e0e0、激活栏目为紫色圆角块（#7225a6 白字）、
                 右侧圆形头像 / 登录按钮；按用户决策 Q-UI-1 保留空间自身名称与栏目。
                 E2E 依赖选择器：.sp-header__nav-item、.sp-header__title —— 保持不变。
  当前版本：     3.1
  创建信息：     AI研发 2026-12-11
  修改记录：
    - 2026-12-13：阶段 2 UI 改版，套用 zip 顶栏视觉（架构师）
    - 2026-12-13 v3.1：Q-F3 默认栏目 6 → 7（news 新闻中心），按子路由是否存在自动显隐（架构师）
-->
<template>
  <header class="sp-header">
    <div class="sp-header__inner">
      <router-link :to="`/space/${slug}/home`" class="sp-header__brand">
        <img v-if="logoUrl" :src="logoUrl" class="sp-header__logo" alt="logo" />
        <span v-else class="sp-header__logo sp-header__logo--text">{{ (industry?.short || '数')[0] }}</span>
        <span class="sp-header__brand-text">
          <span class="sp-header__title">{{ title }}</span>
          <span class="sp-header__sub">SHANXI (TAIYUAN) TRUSTED DATA SPACE</span>
        </span>
      </router-link>
      <nav class="sp-header__nav">
        <router-link
          v-for="c in columns"
          :key="c.code"
          :to="`/space/${slug}/${c.code}`"
          class="sp-header__nav-item"
          :class="{ 'is-active': isActive(c.code) }"
        >
          {{ c.name }}
        </router-link>
      </nav>
      <div class="sp-header__right">
        <template v-if="hasToken">
          <el-dropdown trigger="click" @command="onUserCommand">
            <div class="sp-header__user">
              <span class="sp-header__avatar">{{ avatarText }}</span>
              <span class="sp-header__user-name">{{ nickname }}</span>
              <el-icon class="sp-header__caret"><arrow-down /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="workbenchPath" command="workbench">进入工作台</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <el-button v-else class="sp-header__btn" @click="goLogin">登录</el-button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { getToken } from '@/utils/auth';
import { useSpaceTheme } from '@/hooks/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import { useUserStore } from '@/store/modules/user';
import { accessibleAdminEnds } from '@/utils/trustspace/adminEnd';
import { redirectToUamLogin } from '@/utils/request';
import { logoutByUam } from '@/api/login';
import { ElMessageBox } from 'element-plus';

const route = useRoute();
const router = useRouter();
const { space, industry } = useSpaceTheme();
const spaceStore = useSpaceStore();
const userStore = useUserStore();

const slug = computed(() => String(route.params.spaceCode || ''));
const title = computed(() => space.value?.spaceName || (industry.value ? `${industry.value.name}可信数据空间` : '可信数据空间'));
const logoUrl = computed<string | undefined>(() => space.value?.logoUrl || undefined);
const hasToken = computed(() => !!getToken());
const nickname = computed(() => userStore.nickname || '');
const avatarText = computed(() => (nickname.value ? nickname.value.charAt(0) : '用'));
/** 有管理端权限时给「进入工作台」；门户普通用户无权限则不显示 */
const workbenchPath = computed(() => {
  const ends = accessibleAdminEnds(userStore.permissions || []);
  return ends.length ? ends[0].workbenchPath : '';
});

const DEFAULT_COLUMNS = [
  { code: 'home', name: '首页' },
  { code: 'trade', name: '交易大厅' },
  { code: 'demand', name: '需求大厅' },
  { code: 'merchant', name: '数商大厅' },
  { code: 'news', name: '新闻中心' },
  { code: 'about', name: '空间介绍' },
  { code: 'join', name: '入驻申请' }
];
/** 栏目优先取门户配置（P04 维护，含开关与排序），为空时回退默认 7 栏目（Q-F3 新增 news 新闻中心）；只保留有对应路由的 code；
 *  news 页面由 W2 R7 落地，之前自动隐藏（hasRoute） */
const KNOWN = new Set(DEFAULT_COLUMNS.map((c) => c.code));
/** 已声明但页面尚未落地的栏目（如 news）：按路由表是否存在子路由 /space/:spaceCode/<code> 决定显隐，避免 404 入口 */
const PORTAL_ROUTE_RE = /^\/space\/:spaceCode[^/]*\/([a-z]+)(\/|$)/;
const routeCodes = computed(() => new Set(router.getRoutes().map((r) => PORTAL_ROUTE_RE.exec(r.path)?.[1]).filter(Boolean) as string[]));
const hasRoute = (code: string) => routeCodes.value.has(code);
const columns = computed(() => {
  const cfg = spaceStore.portalColumns.filter((c) => KNOWN.has(c.code) && hasRoute(c.code));
  if (!cfg.length) return DEFAULT_COLUMNS.filter((c) => hasRoute(c.code));
  return [...cfg].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)).map((c) => ({ code: c.code, name: c.name || DEFAULT_COLUMNS.find((d) => d.code === c.code)!.name }));
});

const isActive = (code: string) => route.path === `/space/${slug.value}/${code}` || route.path.startsWith(`/space/${slug.value}/${code}/`);
const goLogin = () => void redirectToUamLogin();
const onUserCommand = async (cmd: string) => {
  if (cmd === 'workbench' && workbenchPath.value) {
    router.push(workbenchPath.value);
    return;
  }
  if (cmd === 'logout') {
    try {
      await ElMessageBox.confirm('确定退出登录吗？', '提示', { type: 'warning' });
    } catch {
      return;
    }
    // 退出：按一期门户逻辑，带一期 token 调一期 /auth/uam/logout，有返回 url 则跳 4A
    let jumpUrl = '';
    try {
      const res: any = await logoutByUam();
      jumpUrl = res?.data?.url || res?.url || '';
    } catch {
      /* 接口失败仍清本地 */
    }
    userStore.clearSession();
    if (jumpUrl) {
      window.location.href = jumpUrl;
      return;
    }
    window.location.href = `${window.location.origin}/`;
  }
};
</script>

<style lang="scss" scoped>
.sp-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--sp-header-height, 70px);
  background: #fff;
  border-bottom: 1px solid var(--sp-border, #e0e0e0);
  z-index: 100;

  &__inner {
    max-width: var(--sp-container, 1500px);
    height: 100%;
    margin: 0 auto;
    padding: 0 24px;
    display: flex;
    align-items: center;
    gap: 28px;
  }

  &__brand {
    display: flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
    flex-shrink: 0;
  }

  &__logo {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    object-fit: cover;

    &--text {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--sp-hero-gradient);
      color: #fff;
      font-weight: 600;
      font-size: 18px;
    }
  }

  &__brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;
  }

  &__title {
    font-size: 18px;
    font-weight: 600;
    color: var(--sp-text, #262626);
    white-space: nowrap;
    letter-spacing: 0.5px;
  }

  &__sub {
    margin-top: 3px;
    font-size: 11px;
    color: var(--sp-text-secondary, #999);
    white-space: nowrap;
    letter-spacing: 0.4px;
    transform-origin: left center;
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: 12px;
    height: 100%;
  }

  &__nav-item {
    display: inline-flex;
    align-items: center;
    height: 36px;
    padding: 0 18px;
    border-radius: 6px;
    font-size: 16px;
    color: var(--sp-text-regular, #666);
    text-decoration: none;
    white-space: nowrap;
    transition:
      color 0.2s,
      background-color 0.2s;

    &:hover {
      color: var(--sp-brand, #7225a6);
      background: var(--sp-brand-lighter, #f0e9fb);
    }

    &.is-active {
      color: #fff;
      font-weight: 500;
      background: var(--sp-brand, #7225a6);
    }
  }

  &__right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 16px;
    flex-shrink: 0;
  }

  &__btn.el-button {
    background: var(--sp-brand, #7225a6);
    border-color: var(--sp-brand, #7225a6);
    color: #fff;
    border-radius: 6px;
    padding: 0 22px;
    height: 36px;

    &:hover {
      background: var(--sp-brand-dark, #5b1d86);
      border-color: var(--sp-brand-dark, #5b1d86);
    }
  }

  &__user {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 4px 6px;
    border-radius: 6px;
    &:hover {
      background: var(--sp-brand-lighter, #f0e9fb);
    }
  }

  &__avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--sp-brand-gradient);
    color: #fff;
    font-size: 14px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__user-name {
    font-size: 14px;
    color: var(--sp-text, #262626);
    max-width: 100px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__caret {
    font-size: 12px;
    color: var(--sp-text-secondary, #999);
  }

  /* 移动端 ≤768px：品牌缩短、栏目导航横向滚动（不换行、不溢出页面）、隐藏次要链接 */
  @media (max-width: 768px) {
    &__inner {
      padding: 0 12px;
      gap: 12px;
      min-width: 0;
    }

    &__brand {
      gap: 6px;
      min-width: 0;
    }

    &__logo {
      width: 28px;
      height: 28px;
      font-size: 14px;
    }

    &__title {
      font-size: 15px;
      max-width: 120px;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &__sub {
      display: none;
    }

    &__nav {
      flex: 1 1 auto;
      min-width: 0;
      margin-left: 0;
      gap: 4px;
      overflow-x: auto;
      overflow-y: hidden;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    &__nav-item {
      font-size: 14px;
      height: 30px;
      padding: 0 10px;
      flex-shrink: 0;
    }

    &__right {
      gap: 8px;
    }

    &__btn.el-button {
      padding: 0 12px;
      height: 30px;
      font-size: 13px;
    }

    &__link,
    &__user-name {
      display: none;
    }
  }
}
</style>
