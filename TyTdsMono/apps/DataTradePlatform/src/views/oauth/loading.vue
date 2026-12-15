<!--
  标题：         oauth/loading.vue
  功能：         单点登录入站中转页（授权码换票后跳转目标页）
  作者：         郭旭东
  创建时间：     2026-08-18
  修改记录：
    - 2026-08-19：支持 merOrderManage / userOrderManage；有 code 时已登录先退出再 SSO
    - 2026-09-04：支持 accountVerification；换票后按 enrollType 分流至认证页
    - 2026-12-01：门户 SSO 未绑定角色时跳 4A 登录，不进站内 /login（修改人：yaolei）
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
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { resolvePostLoginPath, loadBusinessRoutes, isUnboundRole, exitUnboundRole } from '@/utils/menu';
import { needsAccountVerification, syncSubjectIdentityStatus, resolveAccountVerificationRoute } from '@/utils/subjectIdentity';
import { loginByCode } from '@/api/oauth';
import { getUamLoginEntry } from '@/api/login';

/**
 * 外部跳转允许的目标页：route 查询参数 → 最终路径
 * - requireId: true 时必须带 id，否则回落默认首页
 */
const ALLOWED_ROUTES: Record<
  string,
  {
    requireId?: boolean;
    build: (id: string) => string;
  }
> = {
  /** 我的身份只保留买方页面，外部仍传 merMyIdentity 时进买方 */
  merMyIdentity: {
    build: () => '/userMyIdentity'
  },
  /** 卖方（数商）订单管理 */
  merOrderManage: {
    build: () => '/merOrderManage'
  },
  /** 买方（用户）订单管理 */
  userOrderManage: {
    build: () => '/userOrderManage'
  },
  /** 门户跳转：主体认证入口（最终页由 enrollType 再分流） */
  accountVerification: {
    build: () => '/accountVerification'
  }
};

/** 模块级防重入：addRoute rematch / 组件二次挂载时避免重复换票 */
let oauthHandling = false;

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const permissionStore = usePermissionStore();
const subjectIdentityStore = useSubjectIdentityStore();
const tipText = ref('认证处理中，请稍候...');
const errorText = ref('');

const displayText = computed(() => errorText.value || tipText.value);

/** 根据 route（+ 可选 id）解析跳转目标，非法或不支持时返回 undefined */
function resolveTargetPath(): string | undefined {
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
}

/** 清理动态菜单缓存，避免换账号后沿用旧用户路由 */
function clearPermissionCache() {
  permissionStore.setRoutes([]);
  permissionStore.setSidebarRouters([]);
  permissionStore.defaultRoutes = [];
  permissionStore.topbarRouters = [];
}

/**
 * 有 code 且本地已登录时：先退出当前会话，再继续 SSO
 * logout 接口失败时仍清理本地态，保证后续换票可进行
 */
async function logoutIfNeeded() {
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
}

/**
 * 换票成功后分流：对齐登录页
 * 1. getInfo → sync enrollType
 * 2. 需认证 → resolveAccountVerificationRoute
 * 3. 已通过 → 业务路由 + 原 route 目标 / 首页
 */
async function redirectAfterAuth(target?: string) {
  tipText.value = '正在同步账号信息...';
  await userStore.getInfo();
  subjectIdentityStore.reset();
  await syncSubjectIdentityStatus();

  if (needsAccountVerification()) {
    await router.replace(resolveAccountVerificationRoute());
    return;
  }

  await loadBusinessRoutes();

  if (isUnboundRole()) {
    await exitUnboundRole();
    try {
      const res: any = await getUamLoginEntry();
      const url = String(res?.data?.url || res?.url || '').trim();
      if (url) {
        window.location.href = url;
        return;
      }
    } catch {
      /* entry 失败兜底站内登录 */
    }
    await router.replace('/login');
    return;
  }

  const redirectUrl = await resolvePostLoginPath(target);
  await router.replace(redirectUrl);
}

async function handleOauthCallback() {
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
      client_id: 'e5cd7e4891bf95d1d19206ce24a7b32e',
      client_code: 'trustspace_business_client_code',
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
}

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
