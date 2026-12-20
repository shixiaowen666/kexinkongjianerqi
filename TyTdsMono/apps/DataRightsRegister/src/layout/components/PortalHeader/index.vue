<template>
  <header class="portal-header">
    <div class="portal-header__inner">
      <router-link class="portal-header__brand" :to="PORTAL_HOME_PATH">
        <img :src="logoTitle" class="portal-header__logo-img" alt="数据产权登记系统" />
      </router-link>

      <nav class="portal-header__nav">
        <router-link :to="PORTAL_HOME_PATH" class="portal-header__nav-item" :class="{ 'is-active': isActive(PORTAL_HOME_PATH) }"> 首页 </router-link>
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="portal-header__nav-item"
          :class="{ 'is-active': isActive(item.path) }"
        >
          {{ item.label }}
        </router-link>
      </nav>

      <div class="portal-header__right">
        <el-button class="portal-switch-btn" @click="handleBackToOfficialWebsite">官网</el-button>
        <el-button class="portal-switch-btn" @click="handleBackToAdmin">工作台</el-button>
        <div class="avatar-container">
          <el-dropdown trigger="click" @command="handleCommand">
            <div class="avatar-wrapper">
              <img v-if="hasUserAvatar" :src="userStore.avatar" class="user-avatar user-avatar--img" alt="" />
              <div v-else class="user-avatar user-avatar--placeholder">{{ avatarText }}</div>
              <span class="user-name">{{ displayName }}</span>
              <el-icon class="dropdown-icon"><arrow-down /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <router-link to="/user/profile">
                  <el-dropdown-item>{{ proxy.$t('navbar.personalCenter') }}</el-dropdown-item>
                </router-link>
                <el-dropdown-item divided command="logout">
                  <span>{{ proxy.$t('navbar.logout') }}</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ElMessageBoxOptions } from 'element-plus/es/components/message-box/src/message-box.type';
import router from '@/router';
import { openPlatformJump } from '@/config/platformUrl';
import { resolvePostLoginPath } from '@/utils/menu';
import { PORTAL_HOME_PATH, PORTAL_NAV_ITEMS } from '@/views/portal/constants';
import logoTitle from '@/assets/logo/logoTitle.png';
import defAva from '@/assets/images/profile.jpg';
import { useUserStore } from '@/store/modules/user';
import { usePermissionStore } from '@/store/modules/permission';
import { logoutByUam } from '@/api/login';

const route = useRoute();
const userStore = useUserStore();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const navItems = PORTAL_NAV_ITEMS;
const displayName = computed(() => userStore.userName);
const hasUserAvatar = computed(() => {
  const url = userStore.avatar;
  return !!url && url !== defAva;
});
const avatarText = computed(() => {
  const name = userStore.userName;
  return name ? name.charAt(0) : '';
});

const isActive = (path: string) => {
  if (path === PORTAL_HOME_PATH) {
    return route.path === path;
  }
  return route.path.startsWith(path);
};

/** 官网：按当前环境字典 website 打开 */
const handleBackToOfficialWebsite = () => {
  openPlatformJump('website');
};

const handleBackToAdmin = async () => {
  const path = await resolvePostLoginPath(undefined);
  router.push(path);
};

/** 门户头部退出：GET /auth/uam/logout（不传 redirect_url；带 token 调完再清本地），有 url 则跳 4A */
const logout = async () => {
  await ElMessageBox.confirm('确定注销并退出系统吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  } as ElMessageBoxOptions);

  let jumpUrl = '';
  try {
    const res: any = await logoutByUam();
    jumpUrl = res?.data?.url || res?.url || '';
  } catch {
    /* 接口失败仍清本地 */
  }
  userStore.clearSession();
  usePermissionStore().resetRouteLoadState();
  proxy?.$tab.closeAllPage();

  if (jumpUrl) {
    window.location.href = jumpUrl;
    return;
  }
  // 无返回 url：回首页由 4A 门禁走 entry
  window.location.href = `${window.location.origin}/`;
};

const handleCommand = (command: string) => {
  if (command === 'logout') {
    logout();
  }
};
</script>

<style lang="scss" scoped>
.portal-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  height: 70px;
  background: #ffffff;
  border-bottom: 1px solid #ebeef5;
}

.portal-header__inner {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 0 24px;
  box-sizing: border-box;
}

.portal-header__brand {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  text-decoration: none;
}

.portal-header__logo-img {
  display: block;
  width: 162px;
  height: 36px;
  object-fit: contain;
}

.portal-header__nav {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 40px;
  flex-shrink: 0;
  align-self: center;
  height: 70px;
  margin-left: 48px;
}

.portal-header__nav-item {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 70px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 18px;
  color: #262626;
  line-height: 25px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    color: #000;
  }

  &.is-active {
    color: #000;
    font-weight: 500;

    &::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: 0;
      width: 24px;
      height: 3px;
      border-radius: 2px;
      background: #177fff;
      transform: translateX(-50%);
    }
  }
}

.portal-header .portal-header__right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: 100%;
  margin-left: auto;

  // 权重与后台导航一致，才能压过全局 36px 按钮规则；本文件的 px 会转成 vw，按钮才能随视口缩放
  .portal-switch-btn.el-button {
    --el-button-size: 26px;
    --el-button-bg-color: #f1f3f7;
    --el-button-text-color: #999999;
    --el-button-border-color: transparent;
    --el-button-hover-bg-color: #ebebeb;
    --el-button-hover-text-color: #666666;
    --el-button-hover-border-color: transparent;
    --el-button-active-bg-color: #ebebeb;
    --el-button-active-text-color: #666666;
    --el-button-active-border-color: transparent;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: auto;
    height: 26px;
    min-height: 26px;
    max-height: 26px;
    line-height: 26px;
    padding: 0 16px;
    align-self: center;
    border: 1px solid transparent;
    border-radius: 8px;
    background: #f1f3f7;
    font-size: 14px;
    font-weight: 400;
    color: #999999;
    cursor: pointer;
    white-space: nowrap;
    margin-left: 0;
    margin-right: 16px;
    transform: none;
    box-shadow: none;
    transition:
      background-color 0.2s ease,
      color 0.2s ease,
      border-color 0.2s ease;

    & + .portal-switch-btn {
      margin-left: 0;
    }

    &:hover,
    &:focus,
    &:focus-visible,
    &:active {
      background: #ebebeb;
      color: #666666;
      border-color: transparent;
      transform: none;
      box-shadow: none;
      outline: none;
    }

    :deep(span) {
      line-height: 1;
    }
  }
}

.avatar-container {
  margin-right: 8px;

  .avatar-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: var(--app-radius-md);
    transition: background 0.2s ease;

    &:hover {
      background: var(--el-fill-color-light);
    }

    .user-avatar {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;

      &--img {
        object-fit: cover;
        display: block;
      }

      &--placeholder {
        background: linear-gradient(135deg, #7c32ae, #5629cb);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        font-weight: 500;
        line-height: 1;
      }
    }

    .user-name {
      font-size: 14px;
      color: var(--el-text-color-primary);
      line-height: 1;
      white-space: nowrap;
    }

    .dropdown-icon {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }
}
</style>
