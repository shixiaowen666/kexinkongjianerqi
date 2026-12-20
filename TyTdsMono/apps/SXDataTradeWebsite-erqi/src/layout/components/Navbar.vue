<!--
  标题：         Navbar.vue
  功能：         管理端顶部导航栏（行业空间端 / 生态管理端共用）—— 墨刀稿 58px 白底顶栏
  说明：         阶段 2 改版（2026-12-13）：顶栏位于侧栏右侧（左偏移 = 侧栏宽度）。
                 左侧：折叠按钮 + 「当前角色：xxx」+ 竖分隔线 + 面包屑；
                 右侧：站内消息、「工作台」下拉（两端间切换）、首字头像 + 昵称下拉。
                 E2E 依赖选择器：.navbar、.navbar .el-badge__content、.portal-switch-btn —— 保持不变。
  当前版本：     3.0
  创建信息：     移植自一期 DataTradePlatform/Navbar.vue，去除 4A 登出 / 工作台 SSO / 身份认证相关逻辑
  修改记录：
    - 2026-12-11：二期初始化（AI研发）
    - 2026-12-13：阶段 2 UI 改版：58px、折叠按钮 / 当前角色 / 面包屑并入顶栏（架构师）
-->
<template>
  <div class="navbar" :class="'nav' + navType">
    <div class="navbar-left">
      <div class="navbar-fold" title="折叠 / 展开菜单" @click="toggleSideBar">
        <svg-icon icon-class="menu-fold" :class="{ 'is-collapsed': !sidebarOpened }" />
      </div>
      <div v-if="roleName" class="navbar-role">
        当前角色：<span class="navbar-role__name">{{ roleName }}</span>
      </div>
      <span v-if="roleName" class="navbar-divider" />
      <breadcrumb v-if="navType == NavTypeEnum.LEFT" class="navbar-breadcrumb" />
      <top-nav v-if="navType == NavTypeEnum.MIX" id="topmenu-container" class="topmenu-container" />
    </div>

    <div class="right-menu flex align-center">
      <!-- 站内消息 -->
      <el-tooltip content="消息中心" effect="dark" placement="bottom">
        <el-badge :value="unreadCount > 0 ? unreadCount : ''" :max="99" class="message-badge">
          <div class="right-menu-item hover-effect" @click="goMessageCenter"><svg-icon icon-class="message" /></div>
        </el-badge>
      </el-tooltip>

      <el-dropdown v-if="switchableEnds.length > 0" trigger="click" @command="handleSwitchEnd">
        <el-button class="portal-switch-btn portal-switch-btn--with-icon">
          工作台
          <el-icon class="portal-switch-btn__icon"><arrow-down /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="end in switchableEnds" :key="end.code" :command="end.workbenchPath" :disabled="end.code === currentEnd?.code">
              {{ end.title }}<span v-if="end.code === currentEnd?.code" class="current-tag">（当前）</span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <div class="avatar-container">
        <el-dropdown trigger="click" @command="handleCommand">
          <div class="avatar-wrapper">
            <div class="user-avatar">{{ avatarText }}</div>
            <span class="user-name">{{ displayName }}</span>
            <el-icon class="dropdown-icon"><arrow-down /></el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <router-link to="/user/profile">
                <el-dropdown-item>个人中心</el-dropdown-item>
              </router-link>
              <el-dropdown-item v-if="settingsStore.showSettings" command="setLayout">
                <span>布局设置</span>
              </el-dropdown-item>
              <el-dropdown-item divided command="logout">
                <span>退出登录</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/store/modules/user';
import { useAppStore } from '@/store/modules/app';
import { useSettingsStore } from '@/store/modules/settings';
import { ElMessageBoxOptions } from 'element-plus/es/components/message-box/src/message-box.type';
import { NavTypeEnum } from '@/enums/NavTypeEnum';
import Breadcrumb from '@/components/Breadcrumb/index.vue';
import { accessibleAdminEnds, resolveAdminEnd } from '@/utils/trustspace/adminEnd';
import { useTsMessageStore } from '@/store/modules/tsMessage';
import { logoutByUam } from '@/api/login';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const appStore = useAppStore();
const settingsStore = useSettingsStore();
const messageStore = useTsMessageStore();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const navType = computed(() => settingsStore.navType);
const sidebarOpened = computed(() => appStore.sidebar.opened);
const displayName = computed(() => userStore.nickname || '');
const roleName = computed(() => userStore.roleName || '');
const avatarText = computed(() => {
  const name = displayName.value;
  return name ? name.charAt(0) : '';
});
const unreadCount = computed(() => messageStore.unreadCount);

const currentEnd = computed(() => resolveAdminEnd(route.path));
const switchableEnds = computed(() => accessibleAdminEnds(userStore.permissions));

onMounted(() => {
  messageStore.refreshUnread();
});

const toggleSideBar = () => {
  appStore.toggleSideBar(false);
};

/** 在行业空间端 / 生态管理端之间切换 */
const handleSwitchEnd = (path: string) => {
  if (path && path !== route.path) {
    router.push(path);
  }
};

const goMessageCenter = () => {
  const end = currentEnd.value;
  router.push(end?.code === 'ECO' ? '/eco-admin/workbench?tab=message' : '/space-admin/eco/message');
};

const logout = async () => {
  await ElMessageBox.confirm('确定注销并退出系统吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  } as ElMessageBoxOptions);
  // 右上角退出：按一期逻辑调一期 /auth/uam/logout（不传 redirect_url），有 url 则跳 4A
  let jumpUrl = '';
  try {
    const res: any = await logoutByUam();
    jumpUrl = res?.data?.url || res?.url || '';
  } catch {
    /* 接口失败仍清本地 */
  }
  userStore.clearSession();
  proxy?.$tab.closeAllPage();
  if (jumpUrl) {
    window.location.href = jumpUrl;
    return;
  }
  window.location.href = `${window.location.origin}/`;
};

const emits = defineEmits(['setLayout']);
const setLayout = () => {
  emits('setLayout');
};
const commandMap: { [key: string]: any } = {
  setLayout,
  logout
};
const handleCommand = (command: string) => {
  if (commandMap[command]) {
    commandMap[command]();
  }
};
</script>

<style lang="scss" scoped>
.flex {
  display: flex;
}

.align-center {
  align-items: center;
}

.navbar {
  height: var(--header-height, 58px);
  overflow: hidden;
  position: relative;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-lighter);
  box-shadow: none;
  display: flex;
  align-items: center;
  padding: 0 20px 0 12px;
  box-sizing: border-box;

  .navbar-left {
    display: flex;
    align-items: center;
    min-width: 0;
    flex: 1;
    gap: 12px;
  }

  .navbar-fold {
    width: 32px;
    height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    cursor: pointer;
    color: var(--el-text-color-regular);
    flex-shrink: 0;
    .svg-icon {
      width: 18px;
      height: 18px;
      transition: transform 0.28s;
      &.is-collapsed {
        transform: rotate(180deg);
      }
    }
    &:hover {
      background: var(--el-fill-color-light);
      color: var(--el-color-primary);
    }
  }

  .navbar-role {
    font-size: 14px;
    color: var(--el-text-color-regular);
    white-space: nowrap;
    flex-shrink: 0;
    &__name {
      color: var(--el-text-color-primary);
      font-weight: 500;
    }
  }

  .navbar-divider {
    width: 1px;
    height: 16px;
    background: var(--el-border-color);
    flex-shrink: 0;
  }

  .navbar-breadcrumb {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
  }

  .topmenu-container {
    position: absolute;
    left: 50px;
  }

  .right-menu {
    height: 100%;
    display: flex;
    align-items: center;
    margin-left: auto;
    flex-shrink: 0;

    &:focus {
      outline: none;
    }

    .message-badge {
      margin-right: 12px;
      display: inline-flex;
      align-items: center;
      // R8-B（UA-39）：徽标锚定图标右上角且与 28px 按钮基线一致
      :deep(.el-badge__content.is-fixed) {
        top: 4px;
        right: 14px;
        transform: translateY(-50%) translateX(100%);
        line-height: 16px;
        height: 16px;
        padding: 0 5px;
      }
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
      --el-button-size: 28px;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 28px;
      min-height: 28px;
      max-height: 28px;
      line-height: 28px;
      padding: 0 14px;
      align-self: center;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 4px;
      background: #fff;
      font-size: 13px;
      font-weight: 400;
      color: var(--el-text-color-regular);
      cursor: pointer;
      white-space: nowrap;
      margin-left: 0;
      margin-right: 12px;
      box-shadow: none;
      transition:
        background-color 0.2s ease,
        color 0.2s ease,
        border-color 0.2s ease;

      &:hover,
      &:focus,
      &:focus-visible,
      &:active {
        background: var(--el-color-primary-light-9);
        color: var(--el-color-primary);
        border-color: var(--el-color-primary-light-7);
        box-shadow: none;
        outline: none;
      }

      :deep(span) {
        line-height: 1;
      }

      &--with-icon {
        gap: 4px;
        padding-right: 10px;
      }

      &__icon {
        margin-left: 2px;
        font-size: 12px;
        color: inherit;
      }
    }

    .avatar-container {
      margin-right: 0;
      margin-left: 4px;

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
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: var(--el-color-primary);
          color: #fff;
          font-size: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .user-name {
          font-size: 14px;
          color: var(--el-text-color-primary);
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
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

.current-tag {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
