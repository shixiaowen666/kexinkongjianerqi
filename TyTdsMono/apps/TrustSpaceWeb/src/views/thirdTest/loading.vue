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

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { setToken } from '@/utils/auth';
import { useUserStore } from '@/store/modules/user';
import { resolvePostLoginPath } from '@/utils/menu';
import { loginByCode } from './api';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const tipText = ref('认证处理中，请稍候...');
const errorText = ref('');
const oauthState = ref('');
const loginData = ref(null);

const displayText = computed(() => errorText.value || tipText.value);

async function handleTokenExchange() {
  const code = String(route.query.code || '');
  oauthState.value = String(route.query.state || '');

  if (!code) {
    errorText.value = '缺少授权码 code，无法登录';
    return;
  }

  tipText.value = '正在登录系统，请稍候...';
  try {
    const loginRes = await loginByCode({
      code,
      client_id: 'e5cd7e4891bf95d1d19206ce24a7b32e',
      client_code: 'jingdong_client_code',
      state: oauthState.value || String(Date.now())
    });
    loginData.value = loginRes?.data ?? null;
    const accessToken = loginData.value?.access_token;
    if (!accessToken) {
      throw new Error('未获取到登录令牌 access_token');
    }

    setToken(accessToken);
    userStore.token = accessToken;
    tipText.value = loginRes?.msg || '登录成功，正在进入系统...';
    ElMessage.success(loginRes?.msg || '登录成功');

    const redirectUrl = await resolvePostLoginPath();
    await router.replace(redirectUrl);
  } catch (error) {
    errorText.value = error?.message || error?.msg || '认证处理失败，请重试';
  }
}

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
