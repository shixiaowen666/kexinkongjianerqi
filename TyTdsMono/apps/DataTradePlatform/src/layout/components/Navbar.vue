<!--
  标题：         Navbar.vue
  功能：         数据交易平台顶部导航栏
  说明：         折叠侧栏、站内信、官网/工作台入口、用户菜单
  当前版本：     1.3
  创建人：       郭旭东
  创建信息：     Created by 郭旭东 on 2026-09-15
  修改记录：
    修改人：        郭旭东
      - 2026-09-15：「官网」改为字典 website 地址跳转（与工作台同源）
    修改人：        yaolei
      - 2026-11-05：右上角退出改为 GET /auth/uam/logout（不传 redirect_url），调完清本地，有 url 则跳转
    修改人：       沈鑫
      - 2026-11-16：企业信息补充模式（needSupply 强制补充）访问认证向导页时，工作台入口放行展示
      - 2026-11-17：工作台入口取消认证相关页面隐藏，改为常驻展示；未通过认证的拦截收敛到工作台弹窗内部
      - 2026-11-24：信息缺失需身份认证（enrollType 1/2/3）或企业信息待补充（needSupply=true）时隐藏「个人中心」入口（头像与退出登录保留）；退出登录 divided 分隔线改为前置菜单项存在时才展示，消除悬空空 li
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
      <el-button class="portal-switch-btn" @click="handleBackToOfficialWebsite"> 官网 </el-button>
      <!-- 工作台入口常驻展示：认证/补充信息期间的跳转限制收敛到 WorkbenchDialog 内部处理 -->
      <el-button class="portal-switch-btn portal-switch-btn--with-icon" @click="handleOpenWorkbench">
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
              <!-- 信息缺失需身份认证（enrollType 1/2/3）时隐藏「个人中心」入口，避免认证期间进入个人中心绕过拦截 -->
              <router-link v-if="showPersonalCenterItem" to="/user/profile">
                <el-dropdown-item>{{ proxy.$t('navbar.personalCenter') }}</el-dropdown-item>
              </router-link>
              <el-dropdown-item v-if="settingsStore.showSettings" command="setLayout">
                <span>{{ proxy.$t('navbar.layoutSetting') }}</span>
              </el-dropdown-item>
              <!-- divided 分隔线仅在上方还有菜单项（个人中心/布局设置）时展示，避免认证/补充模式下悬空出一条空 li -->
              <el-dropdown-item :divided="showPersonalCenterItem || settingsStore.showSettings" command="logout">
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
import { jumpToWorkbenchPlatformSso } from '@/utils/jumpToWorkbenchPlatformSso';
import { needsAccountVerification, needsCompanySupply } from '@/utils/subjectIdentity';
import defAva from '@/assets/images/profile.jpg';

const userStore = useUserStore();
const settingsStore = useSettingsStore();
const permissionStore = usePermissionStore();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const showWorkbenchDialog = ref(false);

const navType = computed(() => settingsStore.navType);
const showLogo = computed(() => settingsStore.sidebarLogo);
const displayName = computed(() => userStore.userName);
const hasUserAvatar = computed(() => {
  const url = userStore.avatar;
  return !!url && url !== defAva;
});
const avatarText = computed(() => {
  const name = userStore.userName;
  return name ? name.charAt(0) : '';
});

/**
 * 是否展示下拉菜单中的「个人中心」入口（/user/profile）
 * 依据 /user/status 同步结果：enrollType = 0 审批通过且无需补充企业信息时展示；
 * - enrollType 为 1 审核中 / 2 未认证 / 3 驳回（信息缺失需身份认证）时隐藏，避免认证期间绕过拦截
 * - needSupply = true（企业基础信息待补充，强制补充模式）时同样隐藏
 * 头像区域与退出登录保留展示；store 为响应式，认证状态同步完成后自动生效
 */
const showPersonalCenterItem = computed(() => !needsAccountVerification() && !needsCompanySupply());

/** 跳转官网：与工作台一致，按平台字典 website 取址后打开 */
const handleBackToOfficialWebsite = async () => {
  await jumpToWorkbenchPlatformSso('website');
};

/** 打开工作台弹窗 */
const handleOpenWorkbench = () => {
  showWorkbenchDialog.value = true;
};

/** 右上角退出：GET /auth/uam/logout（不传 redirect_url；带 token 调完再清本地），有 url 则跳 4A */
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
