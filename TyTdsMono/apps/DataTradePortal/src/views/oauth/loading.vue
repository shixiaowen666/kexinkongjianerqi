<!--
  标题：         oauth/loading.vue
  功能：         单点登录入站中转页（授权码换票后跳转目标页）
  作者：         郭旭东
  创建时间：     2026-08-18
  修改记录：
    - 2026-08-26：对齐数据交易平台逻辑；route 目前仅支持 home；有 code 时已登录先退出再 SSO
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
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
  /** 数据交易门户首页 */
  home: {
    build: () => '/home'
  }
};

/** 模块级防重入：addRoute rematch / 组件二次挂载时避免重复换票 */
let oauthHandling = false;

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const permissionStore = usePermissionStore();
const tipText = ref('认证处理中，请稍候...');
const errorText = ref('');

const displayText = computed(() => errorText.value || tipText.value);

/** 根据 route（+ 可选 id）解析跳转目标，非法或不支持时返回 undefined（登录后回首页） */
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

async function redirectAfterAuth(target?: string) {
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

    // 链接带 code：已登录则先退出，再走单点登录
    await logoutIfNeeded();

    tipText.value = '正在登录系统，请稍候...';
    const loginRes = await loginByCode({
      code,
      client_id: import.meta.env.VITE_APP_CLIENT_ID,
      client_code: 'trustspace_portal_client_code',
      state: oauthState || String(Date.now())
    });
    const loginData = loginRes?.data ?? null;
    const accessToken = loginData?.access_token;
    if (!accessToken) {
      throw new Error('未获取到登录令牌 access_token');
    }

    setToken(accessToken);
    userStore.token = accessToken;
    // 换票后强制重新拉取用户信息，避免沿用旧会话的 roles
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
  background: #f8f5fe;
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
  stroke: #7c32ae;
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
