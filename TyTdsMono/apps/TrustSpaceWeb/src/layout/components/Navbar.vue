<!--
  标题：         Navbar.vue
  功能：         顶部导航栏
  说明：         左侧 Logo / 折叠；右侧工作台入口与用户菜单
  修改记录：
    修改人：        郭旭东
      - 2026-09-14：顶部新增「工作台」按钮，弹窗逻辑与样式对齐数据交易平台
      - 2026-12-11：有 avatar 展示图片；无 avatar 展示紫色渐变首字母
-->
<template>
  <div class="navbar" :class="'nav' + navType">
    <div v-if="navType == NavTypeEnum.LEFT && showLogo" class="navbar-brand">
      <!-- <span class="navbar-logo-placeholder">LOGO</span>
      <span class="navbar-brand-title">可信数据空间</span> -->
      <img :src="logoTitle" class="sidebarLogoTitle" alt="logo" />
    </div>

    <top-nav v-if="navType == NavTypeEnum.MIX" id="topmenu-container" class="topmenu-container" />

    <template v-if="navType == NavTypeEnum.TOP">
      <logo v-show="showLogo" :collapse="false"></logo>
      <top-bar id="topbar-container" class="topbar-container" />
    </template>
    <div class="right-menu flex align-center">
      <StationMessageCenter />
      <el-button class="portal-switch-btn portal-switch-btn--with-icon" disabled>
        工作台
        <el-icon class="portal-switch-btn__icon"><arrow-down /></el-icon>
      </el-button>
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
              <el-dropdown-item v-if="settingsStore.showSettings" command="setLayout">
                <span>{{ proxy.$t('navbar.layoutSetting') }}</span>
              </el-dropdown-item>
              <el-dropdown-item divided command="logout">
                <span>{{ proxy.$t('navbar.logout') }}</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <WorkbenchDialog v-model="showWorkbenchDialog" />
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/store/modules/user';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore } from '@/store/modules/permission';
import { logoutByUam } from '@/api/login';
import { ElMessageBoxOptions } from 'element-plus/es/components/message-box/src/message-box.type';
import { NavTypeEnum } from '@/enums/NavTypeEnum';
import Logo from '@/layout/components/Sidebar/Logo.vue';
import logoTitle from '@/assets/logo/logoTitle.png';
import TopBar from './TopBar/index.vue';
import StationMessageCenter from './StationMessageCenter.vue';
import WorkbenchDialog from '@/components/WorkbenchDialog/index.vue';
import defAva from '@/assets/images/profile.jpg';

const userStore = useUserStore();
const settingsStore = useSettingsStore();
const permissionStore = usePermissionStore();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const showWorkbenchDialog = ref(false);

const navType = computed(() => settingsStore.navType);
const showLogo = computed(() => settingsStore.sidebarLogo);
const displayName = computed(() => userStore.userName);
/** 顶栏：接口有真实头像用图，否则首字母占位（与 store 默认图区分） */
const hasUserAvatar = computed(() => {
  const url = userStore.avatar;
  return !!url && url !== defAva;
});
const avatarText = computed(() => {
  const name = userStore.userName;
  return name ? name.charAt(0) : '';
});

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
  permissionStore.resetRouteLoadState();
  proxy?.$tab.closeAllPage();
  if (jumpUrl) {
    window.location.href = jumpUrl;
    return;
  }
  // 无返回 url：回首页由 4A 门禁走 entry
  window.location.href = `${window.location.origin}/`;
};

const emits = defineEmits(['setLayout']);
const setLayout = () => {
  emits('setLayout');
};
// 定义Command方法对象 通过key直接调用方法
const commandMap: { [key: string]: any } = {
  setLayout,
  logout
};
const handleCommand = (command: string) => {
  // 判断是否存在该方法
  if (commandMap[command]) {
    commandMap[command]();
  }
};
</script>

<style lang="scss" scoped>
.navbar.navtop {
  .hamburger-container {
    display: none !important;
  }
}

.flex {
  display: flex;
}

.align-center {
  align-items: center;
}

.navbar {
  height: 50px;
  overflow: hidden;
  position: relative;
  background: var(--el-bg-color);
  border-bottom: none;
  box-shadow: none;
  display: flex;
  align-items: center;
  padding: 0 16px;
  box-sizing: border-box;

  .navbar-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    margin-right: 12px;
    cursor: default;
    user-select: none;

    .navbar-logo-placeholder {
      color: var(--navbar-logo-placeholder);
      font-size: 14px;
      font-weight: 600;
      line-height: 1;
      letter-spacing: 0.5px;
    }

    .navbar-brand-title {
      color: var(--navbar-brand-title);
      font-size: 16px;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
    }
  }

  .hamburger-container {
    line-height: 46px;
    height: 100%;
    //float: left;
    cursor: pointer;
    transition: background 0.3s;
    -webkit-tap-highlight-color: transparent;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    margin-right: 8px;

    &:hover {
      background: var(--el-fill-color-lighter);
    }
  }

  .topmenu-container {
    position: absolute;
    left: 50px;
  }

  .topbar-container {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    overflow: hidden;
    margin-left: 8px;
  }

  .errLog-container {
    display: inline-block;
    vertical-align: top;
  }

  .right-menu {
    height: 100%;
    display: flex;
    align-items: center;
    margin-left: auto;

    &:focus {
      outline: none;
    }

    .right-menu-item {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0 8px;
      height: 32px;
      font-size: 18px;
      color: var(--el-text-color-regular);
      border-radius: var(--app-radius-md);

      &.hover-effect {
        cursor: pointer;
        transition:
          background 0.2s ease,
          color 0.2s ease;

        &:hover {
          background: var(--el-fill-color-light);
          color: var(--el-color-primary);
        }
      }
    }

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
      height: 26px;
      min-height: 26px;
      max-height: 26px;
      line-height: 26px;
      padding: 0 16px;
      align-self: center;
      border: 1px solid transparent;
      border-radius: 8px;
      background: #f5f5f5;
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

      &.is-disabled,
      &:disabled {
        cursor: not-allowed;
        background: #f5f5f5;
        color: #c0c4cc;
        border-color: transparent;
        opacity: 0.7;
      }

      :deep(span) {
        line-height: 1;
      }

      /* 文案后的下拉箭头（工作台按钮） */
      &--with-icon {
        gap: 4px;
        padding-right: 12px;
      }

      &__icon {
        margin-left: 2px;
        font-size: 12px;
        color: inherit;
      }
    }

    .avatar-container {
      margin-right: 24px;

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
  }
}
.sidebarLogoTitle {
  width: 162px;
  height: 36px;
}
</style>
