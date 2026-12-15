<!--
  标题：      thirdTest/loading.vue
  功能：      统一身份认证回调中转页（授权码换票后进入系统）
  说明：      路由 /thirdAuthLoading（与基础支撑平台一致）
  当前版本：   1.0
  开发信息：   Migrated from TrustSpaceWeb 2026-09-09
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

<script setup lang="ts" name="ThirdAuthLoading">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getToken, setToken } from '@/utils/auth';
import { useUserStore } from '@/store/modules/user';
import { usePermissionStore } from '@/store/modules/permission';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { resolvePostLoginPath, loadBusinessRoutes } from '@/utils/menu';
import { needsAccountVerification, syncSubjectIdentityStatus, resolveAccountVerificationRoute } from '@/utils/subjectIdentity';
import { loginByCode } from './api';

/** 模块级防重入：addRoute rematch / 组件二次挂载时避免重复换票 */
let authHandling = false;

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const permissionStore = usePermissionStore();
const subjectIdentityStore = useSubjectIdentityStore();
const tipText = ref('认证处理中，请稍候...');
const errorText = ref('');

const displayText = computed(() => errorText.value || tipText.value);

/** 清理动态菜单缓存，避免换账号后沿用旧用户路由 */
const clearPermissionCache = () => {
  permissionStore.setRoutes([]);
  permissionStore.setSidebarRouters([]);
  permissionStore.defaultRoutes = [];
  permissionStore.topbarRouters = [];
};

/**
 * 有 code 且本地已登录时：先退出当前会话，再继续换票
 * logout 接口失败时仍清理本地态，保证后续换票可进行
 */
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

/**
 * 换票成功后分流：对齐 oauth/loading
 * 1. getInfo → sync enrollType
 * 2. 需认证 → resolveAccountVerificationRoute
 * 3. 已通过 → 业务路由 + 首页
 */
const redirectAfterAuth = async () => {
  tipText.value = '正在同步账号信息...';
  await userStore.getInfo();
  subjectIdentityStore.reset();
  await syncSubjectIdentityStatus();

  if (needsAccountVerification()) {
    await router.replace(resolveAccountVerificationRoute());
    return;
  }

  await loadBusinessRoutes();
  const redirectUrl = await resolvePostLoginPath();
  await router.replace(redirectUrl);
};

/** 用授权码换票并进入系统 */
const handleTokenExchange = async () => {
  if (authHandling) {
    return;
  }
  authHandling = true;

  const code = String(route.query.code || '');
  const oauthState = String(route.query.state || '');

  try {
    if (!code) {
      errorText.value = '缺少授权码 code，无法登录';
      authHandling = false;
      return;
    }

    await logoutIfNeeded();

    tipText.value = '正在登录系统，请稍候...';
    const loginRes = await loginByCode({
      code,
      client_id: 'e5cd7e4891bf95d1d19206ce24a7b32e',
      client_code: 'jingdong_client_code',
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

    await redirectAfterAuth();
    authHandling = false;
  } catch (error: any) {
    authHandling = false;
    errorText.value = error?.message || error?.msg || '认证处理失败，请重试';
  }
};

onMounted(() => {
  handleTokenExchange();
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
