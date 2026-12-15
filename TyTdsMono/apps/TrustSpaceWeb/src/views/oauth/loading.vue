<!--
  标题：         oauth/loading.vue
  功能：         单点登录入站中转页（授权码换票后跳转目标页）
  说明：         client_code=trustspace_bs_platform_client_code（与后端 oauth 客户端一致）
  开发信息：     2026-09-11
-->
<template>
  <div class="auth-loading-page">
    <div class="auth-loading-content">
      <svg v-if="!errorText" class="circular" viewBox="0 0 50 50">
        <circle class="path" cx="25" cy="25" r="20" fill="none" />
      </svg>
      <p class="auth-loading-text" :class="{ 'is-error': !!errorText }">{{ displayText }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getToken, setToken } from '@/utils/auth';
import { useUserStore } from '@/store/modules/user';
import { usePermissionStore } from '@/store/modules/permission';
import { resolvePostLoginPath } from '@/utils/menu';
import { loginByCode } from '@/api/oauth';

/** 本系统入站 SSO 客户端编码（须与出站方 oauthOutbound.client_code 一致） */
const OAUTH_CLIENT_CODE = 'trustspace_bs_platform_client_code';

const ALLOWED_ROUTES: Record<
  string,
  {
    requireId?: boolean;
    build: (id: string) => string;
  }
> = {
  home: {
    build: () => '/'
  }
};

let oauthHandling = false;

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const permissionStore = usePermissionStore();
const tipText = ref('认证处理中，请稍候...');
const errorText = ref('');

const displayText = computed(() => errorText.value || tipText.value);

const resolveTargetPath = (): string | undefined => {
  const routeKey = String(route.query.route || '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
  const id = String(route.query.id || '').trim();
  const conf = ALLOWED_ROUTES[routeKey];
  if (!conf) {
    return undefined;
  }
  if (conf.requireId && !id) {
    return undefined;
  }
  return conf.build(id);
};

const clearPermissionCache = () => {
  permissionStore.setRoutes([]);
  permissionStore.setSidebarRouters([]);
  permissionStore.defaultRoutes = [];
  permissionStore.topbarRouters = [];
};

const logoutIfNeeded = async () => {
  if (!getToken()) {
    return;
  }
  tipText.value = '检测到已登录，正在退出当前账号...';
  try {
    await userStore.logout();
  } catch {
    userStore.clearSession();
  }
  clearPermissionCache();
};

const redirectAfterAuth = async (target?: string) => {
  tipText.value = '正在同步账号信息...';
  await userStore.getInfo();
  const redirectUrl = await resolvePostLoginPath(target);
  await router.replace(redirectUrl);
};

const handleOauthCallback = async () => {
  if (oauthHandling) {
    return;
  }
  oauthHandling = true;

  const code = String(route.query.code || '');
  const oauthState = String(route.query.state || '');
  const target = resolveTargetPath();

  try {
    if (!code) {
      errorText.value = '缺少授权码 code，无法登录';
      oauthHandling = false;
      return;
    }

    await logoutIfNeeded();

    tipText.value = '正在登录系统，请稍候...';
    const loginRes = await loginByCode({
      code,
      client_id: import.meta.env.VITE_APP_CLIENT_ID,
      client_code: OAUTH_CLIENT_CODE,
      state: oauthState || String(Date.now())
    });
    const loginData = loginRes?.data ?? null;
    const accessToken = loginData?.access_token;
    if (!accessToken) {
      throw new Error('未获取到登录令牌 access_token');
    }

    setToken(accessToken);
    userStore.token = accessToken;
    userStore.roles = [];
    userStore.permissions = [];

    tipText.value = loginRes?.msg || '登录成功，正在进入系统...';
    ElMessage.success(loginRes?.msg || '登录成功');

    await redirectAfterAuth(target);
    oauthHandling = false;
  } catch (error: any) {
    oauthHandling = false;
    errorText.value = error?.message || error?.msg || '认证处理失败，请重试';
  }
};

onMounted(() => {
  handleOauthCallback();
});
</script>

<style scoped lang="scss">
.auth-loading-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f3f6fb;
}

.auth-loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.circular {
  width: 42px;
  height: 42px;
  animation: loading-rotate 2s linear infinite;
}

.path {
  stroke: #177fff;
  stroke-width: 2;
  stroke-linecap: round;
  animation: loading-dash 1.5s ease-in-out infinite;
}

.auth-loading-text {
  margin: 0;
  font-size: 14px;
  color: #64748b;
  line-height: 1.5;

  &.is-error {
    color: #f56c6c;
  }
}

@keyframes loading-rotate {
  100% {
    transform: rotate(360deg);
  }
}

@keyframes loading-dash {
  0% {
    stroke-dasharray: 1, 125;
    stroke-dashoffset: 0;
  }

  50% {
    stroke-dasharray: 90, 125;
    stroke-dashoffset: -35;
  }

  100% {
    stroke-dasharray: 90, 125;
    stroke-dashoffset: -124;
  }
}
</style>
