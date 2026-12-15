<!--
  标题：      thirdTest/index.vue
  功能：      统一身份认证服务登录页
  说明：      第三方 OAuth 认证入口；路由 /thirdAuth（与基础支撑平台一致）
  当前版本：   1.2
  开发信息：   Migrated from TrustSpaceWeb 2026-09-09
  修改记录：
    - 2026-09-11：认证成功后按 isAgent 弹出经办人身份选择，与平台登录页一致
    - 2026-09-11：改为 needSelectAgent 为 true 时弹出经办人弹窗
    - 2026-09-11：needSelectAgent 时 authorizeUrl 为空，先弹窗再用 authSession 二次认证换跳转地址
-->
<template>
  <div class="auth-page">
    <el-card class="auth-panel" shadow="never">
      <header class="auth-brand">
        <h1>统一身份认证服务</h1>
      </header>

      <el-form class="auth-form" label-position="top" @submit.prevent="handleSubmit">
        <el-form-item label="账号">
          <el-input v-model="form.username" autocomplete="username" placeholder="请输入账号" clearable />
        </el-form-item>

        <el-form-item label="密码">
          <el-input
            v-model="form.password"
            type="password"
            autocomplete="current-password"
            placeholder="请输入密码"
            show-password
            clearable
            @keyup.enter="handleSubmit"
          />
        </el-form-item>

        <el-form-item class="auth-submit-item">
          <el-button type="primary" class="auth-submit" :loading="loading" native-type="submit">
            {{ loading ? '认证中...' : '请求认证' }}
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <AgentLoginDialog
      v-model="agentDialogVisible"
      :companies="agentCompanies"
      :confirming="agentConfirming"
      @close="handleAgentDialogClose"
      @confirm="handleAgentConfirm"
    />
  </div>
</template>

<script setup lang="ts" name="ThirdAuth">
import { reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { LoginUserAgentItem } from '@/api/types';
import { setToken } from '@/utils/auth';
import { useUserStore } from '@/store/modules/user';
import AgentLoginDialog from '@/views/login/components/AgentLoginDialog.vue';
import { authenticate } from './api';

const route = useRoute();
const userStore = useUserStore();
const loading = ref(false);

const form = reactive({
  username: '',
  password: ''
});

/** 经办人弹窗：是否展示 */
const agentDialogVisible = ref(false);
/** 经办人可选企业列表 */
const agentCompanies = ref<LoginUserAgentItem[]>([]);
/** 经办人确认中（防重复提交） */
const agentConfirming = ref(false);
/** 首次认证返回的会话，二次认证换 authorizeUrl */
const pendingAuthSession = ref('');
/** 若首次已返回授权地址则直接使用 */
const pendingAuthorizeUrl = ref('');

/** 判断认证响应是否需要弹出经办人身份选择 */
const needSelectAgentFlag = (value: unknown): boolean => {
  return value === true || value === 1 || value === '1' || value === 'true';
};

/** 从 URL 读取 OAuth 回调参数 */
const getUrlParams = () => {
  const { query } = route;
  return {
    clientCode: String(query.clientCode || query.client_code || ''),
    redirectUri: String(query.redirect_uri || ''),
    connectorCode: String(query.connectorCode || query.connector_code || ''),
    state: String(query.state || '')
  };
};

/** 跳转授权地址完成 OAuth */
const redirectToAuthorize = (authorizeUrl: string) => {
  window.location.href = authorizeUrl;
};

/** 写入本地会话 token（若接口返回） */
const applyAccessToken = (token?: string) => {
  if (!token) return;
  setToken(token);
  userStore.token = token;
};

/** 携带 authSession（及可选 agentId）二次认证，换取 authorizeUrl */
const authenticateWithSession = async (agentId?: string | number) => {
  const { clientCode, redirectUri, state, connectorCode } = getUrlParams();
  const payload: Record<string, unknown> = {
    tenantId: '000000',
    clientCode,
    redirectUri,
    connectorCode,
    state,
    authSession: pendingAuthSession.value
  };
  if (agentId !== undefined && agentId !== null && agentId !== '') {
    payload.agentId = agentId;
  }
  const res = await authenticate(payload);
  const data = res.data || {};
  applyAccessToken(data.access_token);
  const authorizeUrl = data.authorizeUrl;
  if (!authorizeUrl) {
    throw new Error('未获取到授权跳转地址');
  }
  return String(authorizeUrl);
};

/** 提交账号密码；needSelectAgent 时先弹窗，否则直接跳转 */
const handleSubmit = async () => {
  loading.value = true;
  try {
    const { clientCode, redirectUri, state, connectorCode } = getUrlParams();
    const res = await authenticate({
      tenantId: '000000',
      clientCode,
      redirectUri,
      connectorCode,
      state,
      username: form.username,
      password: form.password
    });
    const data = res.data || {};
    applyAccessToken(data.access_token);

    // needSelectAgent 时 authorizeUrl 通常为空，须先弹窗，不能提前校验跳转地址
    if (needSelectAgentFlag(data.needSelectAgent)) {
      pendingAuthSession.value = String(data.authSession || '');
      pendingAuthorizeUrl.value = data.authorizeUrl ? String(data.authorizeUrl) : '';
      agentCompanies.value = data.loginUserAgentList || [];
      agentDialogVisible.value = true;
      return;
    }

    const authorizeUrl = data.authorizeUrl;
    if (!authorizeUrl) {
      throw new Error('未获取到授权跳转地址');
    }
    redirectToAuthorize(authorizeUrl);
  } finally {
    loading.value = false;
  }
};

/** 关闭经办人弹窗：清本地会话，不继续授权跳转 */
const handleAgentDialogClose = () => {
  if (agentConfirming.value) return;
  agentDialogVisible.value = false;
  agentCompanies.value = [];
  pendingAuthSession.value = '';
  pendingAuthorizeUrl.value = '';
  userStore.clearSession();
};

/**
 * 身份选择确认：
 * - 个人：用 authSession 二次认证（无 agentId）换 authorizeUrl 后跳转
 * - 经办人：用 authSession + agentId 二次认证换 authorizeUrl 后跳转
 */
const handleAgentConfirm = async (payload: {
  loginType: 'personal' | 'agent';
  agentId?: string | number;
  company?: LoginUserAgentItem;
}) => {
  if (agentConfirming.value) return;

  if (payload.loginType === 'agent') {
    if (payload.agentId === undefined || payload.agentId === null || payload.agentId === '') {
      ElMessage.warning('请选择企业');
      return;
    }
  }

  agentConfirming.value = true;
  try {
    let authorizeUrl = pendingAuthorizeUrl.value;

    if (!authorizeUrl) {
      if (!pendingAuthSession.value) {
        ElMessage.error('认证会话已失效，请重新认证');
        handleAgentDialogClose();
        return;
      }
      authorizeUrl =
        payload.loginType === 'agent'
          ? await authenticateWithSession(payload.agentId)
          : await authenticateWithSession();
    }

    agentDialogVisible.value = false;
    agentCompanies.value = [];
    pendingAuthSession.value = '';
    pendingAuthorizeUrl.value = '';
    redirectToAuthorize(authorizeUrl);
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : String(err));
  } finally {
    agentConfirming.value = false;
  }
};
</script>

<style scoped lang="scss">
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: #f3f6fb;
}

.auth-panel {
  width: 100%;
  max-width: 460px;
  border-radius: 20px;
  border: 1px solid #e8edf5;

  :deep(.el-card__body) {
    padding: 32px;
  }
}

.auth-brand {
  text-align: center;
  margin-bottom: 28px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e8edf5;
}

.auth-brand h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #0f172a;
  letter-spacing: 0.5px;
}

.auth-form {
  margin-top: 4px;

  :deep(.el-form-item__label) {
    color: #64748b;
    font-size: 14px;
    line-height: 20px;
    padding-bottom: 8px;
  }

  :deep(.el-input__wrapper) {
    min-height: 44px;
    border-radius: 10px;
  }
}

.auth-submit-item {
  margin-bottom: 0;
}

.auth-submit {
  width: 100%;
  height: 46px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
}
</style>
