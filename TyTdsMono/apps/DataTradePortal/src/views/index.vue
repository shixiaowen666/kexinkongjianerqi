<!--
  标题：      index.vue
  功能：      门户布局壳（顶栏 + 路由内容区 + 条件底部）
  说明：      主内容由子路由渲染；全站统一使用 HomeFooter
  修改记录：
    - 2026-09-11：顶栏「高质量数据集」调整到「公示入口」之前
    - 2026-09-11：管理员入口跳转改为异步读取平台地址字典
    - 2026-09-11：管理员入口跳转数据交付 / 基础支撑改为 oauthOutbound SSO
    - 2026-10-10：管理员入口仅登录且 roles 含 PlatformAdmin 或 superadmin 时展示 yaolei
    - 2026-11-25：管理员入口跳转改为字典直开（对齐数据交易平台工作台），弃用 oauthOutbound SSO - yaolei
    - 2026-11-26：右上角退出登录改为调用 4A 退出接口 GET /auth/uam/logout；退出后不跳 4A 登录页、不调 /auth/uam/entry，直接回 home 匿名浏览 yaolei
-->
<template>
  <div class="home-page">
    <!-- 顶部导航栏 -->
    <header class="home-header">
      <div class="header-inner">
        <div class="header-left" @click="goHome">
          <img class="header-logo" :src="logoTitle" alt="山西数据交易中心" />
        </div>

        <nav class="header-nav">
          <a v-for="item in navList" :key="item.key" :class="['nav-item', { active: activeNav === item.key }]" @click="handleNavClick(item)">
            <span class="nav-item__label">{{ item.label }}</span>
          </a>
        </nav>

        <div class="header-right">
          <div v-if="showAdminEntry" class="admin-entry" @mouseenter="showAdminPopover = true" @mouseleave="showAdminPopover = false">
            <button type="button" class="header-link">管理员入口</button>
            <Transition name="admin-popover-fade">
              <div v-show="showAdminPopover" class="admin-popover">
                <span class="admin-popover__arrow" aria-hidden="true" />
                <div class="admin-popover__body">
                  <button v-for="item in adminPlatforms" :key="item.key" type="button" class="admin-platform" @click="handleAdminPlatformClick(item)">
                    <span class="admin-platform__icon-wrap">
                      <span class="admin-platform__icon" v-html="item.iconRaw" />
                    </span>
                    <span class="admin-platform__name">{{ item.name }}</span>
                  </button>
                </div>
              </div>
            </Transition>
          </div>
          <button type="button" class="workbench-btn" @click="goWorkbench">工作台</button>
          <template v-if="hasToken">
            <el-dropdown trigger="click" @command="handleCommand">
              <div class="user-info">
                <div class="user-avatar">{{ avatarText }}</div>
                <span class="user-name">{{ userStore.nickname || 'admin' }}</span>
                <el-icon class="user-arrow"><CaretBottom /></el-icon>
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <!-- <el-dropdown-item command="profile">个人中心</el-dropdown-item> -->
                  <!-- <el-dropdown-item command="settings">设置</el-dropdown-item> -->
                  <el-dropdown-item command="logout">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <button v-else type="button" class="login-btn" @click="goLogin">登录</button>
        </div>
      </div>
    </header>

    <!-- 主内容区域：子路由渲染 -->
    <main class="home-main">
      <router-view />
    </main>

    <HomeFooter v-if="showFooter" />

    <WorkbenchDialog v-model="showWorkbenchDialog" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CaretBottom } from '@element-plus/icons-vue';
import { useUserStore } from '@/store/modules/user';
import { useCartStore } from '@/store/modules/cart';
import { getToken } from '@/utils/auth';
import { getUamLoginEntry, logoutByUam } from '@/api/login';
import logoTitle from '@/assets/logo/headerLogo.png';
import dataTradePlatformIcon from '@/assets/icons/svg/dataTradePlattformIcon.svg?raw';
import trustSpaceIcon from '@/assets/icons/svg/trustSpaceIcon.svg?raw';
import HomeFooter from '@/components/HomeFooter/index.vue';
import WorkbenchDialog from '@/components/WorkbenchDialog/index.vue';
import { getWorkbenchPlatformUrl, type WorkbenchPlatformKey } from '@/config/workbenchPlatform';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const cartStore = useCartStore();
const showAdminPopover = ref(false);
const showWorkbenchDialog = ref(false);

interface AdminPlatform {
  key: WorkbenchPlatformKey;
  name: string;
  iconRaw: string;
  url?: string;
}

const adminPlatforms: AdminPlatform[] = [
  { key: 'data-delivery', name: '数据交付平台', iconRaw: dataTradePlatformIcon },
  { key: 'basic-support', name: '基础支撑平台', iconRaw: trustSpaceIcon }
];

const avatarText = computed(() => {
  const name = userStore.nickname;
  return name ? name.charAt(0) : '';
});

const hasToken = computed(() => !!getToken());

/** 仅登录且角色为 PlatformAdmin 或 superadmin 时展示管理员入口 */
const showAdminEntry = computed(() => hasToken.value && userStore.roles.some((role) => role === 'PlatformAdmin' || role === 'superadmin'));

const showFooter = computed(() => !route.meta.hideFooter);

const navList = [
  { key: 'home', label: '首页', path: '/home' },
  { key: 'trade-hall', label: '交易大厅', path: '/trade-hall' },
  { key: 'demand-hall', label: '需求大厅', path: '/demand-hall' },
  { key: 'merchant-hall', label: '数商大厅', path: '/merchant-hall' },
  { key: 'special-zone', label: '特色专区', path: '/specialArea/index' },
  { key: 'news', label: '新闻中心', path: '/news' },
  { key: 'high-quality-dataset', label: '高质量数据集', path: '/high-quality-dataset' },
  { key: 'publicity', label: '公示入口', path: '/publicity' }
];

const activeNav = computed(() => {
  const matched = navList.find((item) => {
    if (item.key === 'special-zone') {
      return route.path === '/specialArea' || route.path.startsWith('/specialArea/');
    }
    return route.path === item.path || route.path.startsWith(`${item.path}/`);
  });
  return matched?.key ?? 'home';
});

const goHome = () => {
  if (route.path !== '/home') {
    router.push('/home');
  }
};

const handleNavClick = (item: (typeof navList)[number]) => {
  if (route.path !== item.path) {
    router.push(item.path);
  }
};

/** 右上角登录：走 4A 统一认证（GET /auth/uam/entry 换地址整页跳转），失败降级站内登录页 */
const goLogin = async () => {
  try {
    const res: any = await getUamLoginEntry();
    const url = res?.data?.url || res?.url;
    if (url) {
      window.location.href = url;
      return;
    }
  } catch (e) {
    console.log('[4A] /auth/uam/entry?purpose=login 失败', e);
  }
  router.push('/login');
};

const handleAdminPlatformClick = async (item: AdminPlatform) => {
  // 对齐数据交易平台工作台：环境字典取地址后直接新窗口打开，不再走 oauthOutbound SSO
  const base = await getWorkbenchPlatformUrl(item.key);
  if (!base) {
    ElMessage.warning('该平台暂未配置跳转地址');
    return;
  }
  window.open(base, '_blank');
};

const goWorkbench = () => {
  showWorkbenchDialog.value = true;
};

const handleCommand = async (command: string) => {
  switch (command) {
    case 'profile':
      router.push('/user/profile');
      break;
    case 'settings':
      break;
    case 'logout':
      try {
        await ElMessageBox.confirm('确定注销并退出系统吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        });
      } catch {
        // 用户取消
        return;
      }
      // 右上角退出：GET /auth/uam/logout（不传 redirect_url；带 token 调完再清本地）
      // 门户与数据交易平台不同：退出后不跳 4A 返回的登录页 url，也不调 /auth/uam/entry，直接回 home 匿名浏览
      try {
        await logoutByUam();
      } catch {
        /* 接口失败仍清本地 */
      }
      userStore.clearSession();
      cartStore.reset();
      // home 在路由白名单内，未登录可直接进入，不会触发 4A 门禁的 entry
      router.replace({ path: '/home' });
      break;
  }
};
</script>

<style lang="scss" scoped>
.home-page {
  width: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #ffffff;
}

.home-header {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  box-sizing: border-box;
  height: 70px;
  margin: 0;
  padding: 0 24px;
  background: #ffffff;
  display: flex;
  align-items: center;
  flex-shrink: 0;
  z-index: 100;
  overflow: visible;
}

.header-inner {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: 100%;
  cursor: pointer;
}

.header-logo {
  height: 40px;
  width: auto;
  object-fit: contain;
}

.header-nav {
  display: flex;
  align-items: center;
  height: 100%;
  margin-left: 80px;
  gap: 24px;
  flex: 1;
  min-width: 0;

  .nav-item {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 0 20px;
    font-size: 18px;
    font-weight: normal;
    color: #999999;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
    border-radius: 6px;
    transition:
      color 0.2s,
      font-weight 0.2s;

    &__label {
      position: relative;
      display: inline-block;
    }

    &.active .nav-item__label::after {
      content: '';
      position: absolute;
      left: 50%;
      top: calc(100% + 17px);
      transform: translateX(-50%);
      width: 24px;
      height: 4px;
      background: #177fff;
      border-radius: 2px;
    }

    &:hover {
      color: #666666;
    }

    &.active {
      color: #333333;
      font-weight: 600;
    }
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-shrink: 0;
  height: 100%;
  margin-left: auto;
}

.header-link {
  padding: 0;
  border: none;
  background: transparent;
  font-size: 14px;
  font-weight: 400;
  color: #999999;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s;

  &:hover {
    color: #666666;
  }
}

.login-btn {
  box-sizing: border-box;
  height: 32px;
  padding: 0 15px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  font-size: 14px;
  font-weight: 400;
  color: #999999;
  cursor: pointer;
  white-space: nowrap;
  transition:
    color 0.2s,
    background 0.2s,
    border-color 0.2s;

  &:hover {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary);
    color: #ffffff;
  }
}

.admin-entry {
  position: relative;
  display: flex;
  align-items: center;
}

.admin-popover {
  position: absolute;
  top: calc(100% + 10px);
  left: 50%;
  z-index: 200;
  transform: translateX(-50%);
  padding: 24px;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);

  &__arrow {
    position: absolute;
    top: -6px;
    left: 50%;
    width: 12px;
    height: 12px;
    background: #ffffff;
    box-shadow: -2px -2px 4px rgba(0, 0, 0, 0.04);
    transform: translateX(-50%) rotate(45deg);
  }

  &__body {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: flex-start;
    gap: 24px;
  }
}

.admin-platform {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 103px;
  height: 98px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  transition: background 0.2s;

  &__icon-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background: #edf4ff;
    transition: background 0.2s;
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    line-height: 0;

    :deep(svg) {
      width: 32px;
      height: 32px;
      display: block;
    }

    :deep(path) {
      transition: fill 0.2s;
    }
  }

  &__name {
    margin-top: 12px;
    font-weight: 400;
    font-size: 14px;
    color: #404040;
    line-height: 1.4;
    white-space: nowrap;
    transition: color 0.2s;
  }

  &:hover {
    background: #fafafa;

    .admin-platform__icon-wrap {
      background: #177fff;
    }

    .admin-platform__icon :deep(path) {
      fill: #ffffff;
    }

    .admin-platform__name {
      color: #177fff;
    }
  }
}

.admin-popover-fade-enter-active,
.admin-popover-fade-leave-active {
  transition: opacity 0.2s ease;
}

.admin-popover-fade-enter-from,
.admin-popover-fade-leave-to {
  opacity: 0;
}

.workbench-btn {
  height: 32px;
  padding: 0 16px;
  border: none;
  border-radius: 16px;
  background: #f5f5f5;
  font-size: 14px;
  font-weight: 400;
  color: #999999;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 0.2s,
    color 0.2s;

  &:hover {
    background: #ebebeb;
    color: #666666;
  }
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 0;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #177fff;
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
  line-height: 32px;
  text-align: center;
}

.user-name {
  font-size: 14px;
  color: #333333;
}

.user-arrow {
  font-size: 12px;
  color: #999999;
}

.home-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  width: 100%;
  margin: 0;
  padding: 0;
  background: #ffffff;
}
</style>
