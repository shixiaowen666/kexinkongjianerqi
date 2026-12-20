<!--
  标题：         login.vue
  功能：         登录页页
  说明：
  当前版本：     1.1
  创建信息：     Created by 纪计伟 2026-06-29
  修改记录：        
    -  2026-06-30：添加滑块验证码代码调整 纪计伟
    -  2026-09-03：经办人 isAgent 登录弹窗分流（参照数据交易平台） yaolei
  修改人：        郭旭东
    -  2026-09-14：临时注释手机登录 Tab 及相关逻辑
    -  2026-09-16：用户服务协议改为 AgreementPreview 弹窗预览
               CodeBuddy - 2026-09-22：用户服务协议改为点击时查询协议接口（status=1、configFileType=1）后预览
               CodeBuddy - 2026-09-23：预览直接使用接口返回的 ossIdFileUrl（不再传 ossId 走下载地址）
               CodeBuddy - 2026-09-23：协议预览改用门户 FileViewer，PDF 交由 PdfViewer（pdf.js 逐页渲染），与下单页协议预览一致
  修改人：        沈鑫
    -  2026-11-24：临时注释登录成功后「未完成认证跳转平台认证页」分流逻辑（continueAfterLogin 内），登录后直接进入门户首页
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="login">
    <div class="login-left">
      <div class="login-logo">
        <img v-if="logoTitle" :src="logoTitle" class="login-logo-img" alt="logo" />
      </div>
      <div class="login-illustration"></div>
    </div>

    <div class="login-right">
      <div class="login-panel">
        <div class="login-header">
          <h3 class="title">{{ title }}</h3>

          <div class="login-tabs">
            <button type="button" class="login-tab active">
              {{ proxy.$t('login.accountLogin') }}
            </button>
            <!-- 临时注释：手机登录 Tab
            <button type="button" class="login-tab" :class="{ active: loginMode === 'phone' }" @click="loginMode = 'phone'">
              {{ proxy.$t('login.phoneLogin') }}
            </button>
            -->
          </div>
        </div>

        <div class="login-form-area">
          <el-form ref="loginRef" :model="loginForm" :rules="loginRules" class="login-form">
            <el-form-item prop="username">
              <el-input v-model="loginForm.username" type="text" size="large" auto-complete="off" :placeholder="proxy.$t('login.username')">
                <template #prefix><svg-icon icon-class="login-user" class="el-input__icon input-icon" /></template>
              </el-input>
            </el-form-item>

            <el-form-item prop="password">
              <el-input
                v-model="loginForm.password"
                type="password"
                size="large"
                auto-complete="off"
                show-password
                :placeholder="proxy.$t('login.password')"
                @keyup.enter="handleLogin"
              >
                <template #prefix><svg-icon icon-class="login-password" class="el-input__icon input-icon" /></template>
              </el-input>
            </el-form-item>
            <el-form-item v-if="captchaEnabled" prop="code">
              <el-input
                v-model="loginForm.code"
                size="large"
                auto-complete="off"
                :placeholder="proxy.$t('login.code')"
                class="login-code-input"
                @keyup.enter="handleLogin"
              >
                <template #prefix><svg-icon icon-class="login-code" class="el-input__icon input-icon" /></template>
              </el-input>
              <div class="login-code">
                <img :src="codeUrl" class="login-code-img" alt="captcha" @click="getCode" />
              </div>
            </el-form-item>
            <el-form-item class="login-btn-item">
              <el-button :loading="loading" size="large" type="primary" class="login-btn" @click.prevent="handleLogin">
                <span v-if="!loading">{{ proxy.$t('login.login') }}</span>
                <span v-else>{{ proxy.$t('login.logging') }}</span>
              </el-button>
            </el-form-item>
          </el-form>

          <!-- 临时注释：手机登录表单
          <el-form v-show="loginMode === 'phone'" ref="phoneLoginRef" :model="phoneForm" :rules="phoneRules" class="login-form">
            <el-form-item prop="phone">
              <el-input v-model="phoneForm.phone" type="text" size="large" auto-complete="off" maxlength="11" :placeholder="proxy.$t('login.phone')">
                <template #prefix><svg-icon icon-class="login-user" class="el-input__icon input-icon" /></template>
              </el-input>
            </el-form-item>
            <el-form-item prop="smsCode">
              <el-input
                v-model="phoneForm.smsCode"
                size="large"
                auto-complete="off"
                :placeholder="proxy.$t('login.smsCode')"
                class="login-code-input"
                @keyup.enter="handlePhoneLogin"
              >
                <template #prefix><svg-icon icon-class="login-code" class="el-input__icon input-icon" /></template>
              </el-input>
              <el-button class="send-code-btn" size="large" :disabled="sendCodeDisabled" @click="handleSendCode">
                {{ sendCodeText }}
              </el-button>
            </el-form-item>
            <el-form-item class="login-btn-item">
              <el-button :loading="phoneLoading" size="large" type="primary" class="login-btn" @click.prevent="handlePhoneLogin">
                <span v-if="!phoneLoading">{{ proxy.$t('login.login') }}</span>
                <span v-else>{{ proxy.$t('login.logging') }}</span>
              </el-button>
            </el-form-item>
          </el-form>
          -->
        </div>

        <div class="login-actions">
          <router-link to="/register" class="login-link">{{ proxy.$t('login.registerNow') }}</router-link>
          <a class="login-link" href="javascript:void(0)" @click.prevent="handleForgotPassword">
            {{ proxy.$t('login.forgotPassword') }}
          </a>
        </div>

        <p class="login-agreement">
          {{ proxy.$t('login.agreementPrefix') }}
          <a class="login-link" href="javascript:void(0)" @click.prevent="handleAgreement">
            {{ proxy.$t('login.userAgreement') }}
          </a>
        </p>
      </div>
    </div>

    <!-- 临时注释：手机登录发短信滑块验证
    <SlideVerify v-model="slideVerifyVisible" @success="onSlideVerifySuccess" />
    -->
    <AgentLoginDialog
      v-model="agentDialogVisible"
      :companies="agentCompanies"
      :confirming="agentConfirming"
      @close="handleAgentDialogClose"
      @confirm="handleAgentConfirm"
    />
    <!-- 用户服务协议预览弹窗：文件由协议接口（status=1、configFileType=1）返回 ossIdFileUrl（store 内已改写为同源地址）
         PDF 交给 FileViewer/PdfViewer（pdf.js 逐页渲染），Word 交给 DocxViewer，与下单页协议预览保持一致 -->
    <el-dialog
      v-model="agreementPreviewVisible"
      title="用户服务协议"
      width="900px"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
      class="agreement-dialog"
    >
      <div class="agreement-dialog__content">
        <FileViewer :is-dialog="false" :file-url="agreementFileUrl" :file-name="agreementFileName" />
      </div>
      <template #footer>
        <div class="agreement-dialog__footer">
          <el-button type="primary" @click="agreementPreviewVisible = false">我已阅读并同意</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { getCodeImg, getTenantList, switchAgentLogin } from '@/api/login';
import { authRouterUrl } from '@/api/system/social/auth';
import { useUserStore } from '@/store/modules/user';
import { LoginData, LoginUserAgentItem, TenantVO } from '@/api/types';
import { to } from 'await-to-js';
import { HttpStatus } from '@/enums/RespEnum';
import { useI18n } from 'vue-i18n';
import { resolvePostLoginPath } from '@/utils/menu';
import { setToken } from '@/utils/auth';
// 临时注释：登录后未认证跳转平台认证页的分流暂缓，恢复时一并放开
// import { needsAccountVerification, syncSubjectIdentityStatus } from '@/utils/subjectIdentity';
// import { jumpToPlatformAuth } from '@/utils/jumpToPlatformAuth';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { useWebsiteStore } from '@/store/modules/website';
import logoTitle from '@/assets/logo/logoTitle.png';
// import SlideVerify from '@/components/SlideVerify/index.vue'; // 临时注释：手机登录
import AgentLoginDialog from './login/components/AgentLoginDialog.vue';
import FileViewer from '@/components/FileViewer/index.vue';

/** 用户服务协议预览弹窗显隐 */
const agreementPreviewVisible = ref(false);
/** 协议文件（点击时查询协议接口获取，fileUrl 即接口返回的 ossIdFileUrl） */
const agreementFileUrl = ref('');
const agreementFileName = ref('');
/** 协议查询中：避免重复点击重复请求 */
const agreementQuerying = ref(false);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const websiteStore = useWebsiteStore();

const title = import.meta.env.VITE_APP_TITLE;
const userStore = useUserStore();
const subjectIdentityStore = useSubjectIdentityStore();
const router = useRouter();
const { t } = useI18n();

// const loginMode = ref<'account' | 'phone'>('account'); // 临时注释：手机登录

const loginForm = ref<LoginData>({
  tenantId: '000000',
  username: '',
  password: '',
  rememberMe: false,
  code: '',
  uuid: ''
} as LoginData);

const loginRules: ElFormRules = {
  tenantId: [{ required: true, trigger: 'blur', message: t('login.rule.tenantId.required') }],
  username: [{ required: true, trigger: 'blur', message: t('login.rule.username.required') }],
  password: [{ required: true, trigger: 'blur', message: t('login.rule.password.required') }],
  code: [{ required: true, trigger: 'change', message: t('login.rule.code.required') }]
};

/* 临时注释：手机登录表单与校验
const phoneForm = ref({
  phone: '',
  smsCode: ''
});

const phoneRules: ElFormRules = {
  phone: [
    { required: true, trigger: 'blur', message: t('login.rule.phone.required') },
    { pattern: /^1[3-9]\d{9}$/, trigger: 'blur', message: t('login.rule.phone.pattern') }
  ],
  smsCode: [{ required: true, trigger: 'blur', message: t('login.rule.smsCode.required') }]
};
*/

const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
const tenantEnabled = ref(true);

const redirect = ref<string>();
const loginRef = ref<ElFormInstance>();
// const phoneLoginRef = ref<ElFormInstance>(); // 临时注释：手机登录
const tenantList = ref<TenantVO[]>([]);
// const phoneLoading = ref(false); // 临时注释：手机登录
// const countdown = ref(0); // 临时注释：手机登录
// const slideVerifyVisible = ref(false); // 临时注释：手机登录发短信滑块
const agentDialogVisible = ref(false);
const agentCompanies = ref<LoginUserAgentItem[]>([]);
const agentConfirming = ref(false);
/* 临时注释：手机登录倒计时
let countdownTimer: ReturnType<typeof setInterval> | null = null;

const sendCodeDisabled = computed(() => countdown.value > 0);
const sendCodeText = computed(() => (countdown.value > 0 ? `${countdown.value}s` : t('login.sendCode')));
*/

watch(
  () => router.currentRoute.value,
  (newRoute: any) => {
    const queryRedirect = newRoute.query?.redirect;
    redirect.value = queryRedirect ? decodeURIComponent(String(queryRedirect)) : undefined;
  },
  { immediate: true }
);

/**
 * 登录成功后的统一后续流程：
 * 原：getInfo → sync enrollType → 未认证则 SSO 跳平台；已通过则进门户首页
 * 2026-11-24：认证跳转分流临时注释，登录成功后直接进入门户首页
 */
const continueAfterLogin = async () => {
  loading.value = true;
  try {
    const [infoErr] = await to(userStore.getInfo());
    if (infoErr) {
      await userStore.logout();
      ElMessage.error(String(infoErr));
      if (captchaEnabled.value) {
        await getCode();
      }
      return;
    }

    // 临时注释：登录后不再强制跳平台认证，直接进入门户首页
    // await syncSubjectIdentityStatus();
    // if (needsAccountVerification()) {
    //   await jumpToPlatformAuth();
    //   return;
    // }

    const redirectUrl = await resolvePostLoginPath(redirect.value);
    await router.replace(redirectUrl);
  } finally {
    loading.value = false;
  }
};

const handleLogin = () => {
  loginRef.value?.validate(async (valid: boolean, fields: any) => {
    if (valid) {
      loading.value = true;
      if (loginForm.value.rememberMe) {
        localStorage.setItem('tenantId', String(loginForm.value.tenantId));
        localStorage.setItem('username', String(loginForm.value.username));
        localStorage.setItem('password', String(loginForm.value.password));
        localStorage.setItem('rememberMe', String(loginForm.value.rememberMe));
      } else {
        localStorage.removeItem('tenantId');
        localStorage.removeItem('username');
        localStorage.removeItem('password');
        localStorage.removeItem('rememberMe');
      }
      subjectIdentityStore.reset();
      const [err, loginRes] = await to(userStore.login(loginForm.value));
      if (!err) {
        // 经办人：先弹身份选择，暂不走 getInfo / 路由
        if (loginRes?.isAgent === true || loginRes?.isAgent === 1 || loginRes?.isAgent === '1' || loginRes?.isAgent === 'true') {
          agentCompanies.value = loginRes.loginUserAgentList || [];
          agentDialogVisible.value = true;
          loading.value = false;
          return;
        }
        await continueAfterLogin();
      } else {
        loading.value = false;
        if (captchaEnabled.value) {
          await getCode();
        }
      }
    } else {
      console.log('error submit!', fields);
    }
  });
};

/** 关闭经办人弹窗：清本地 token，不调后续业务接口 */
const handleAgentDialogClose = () => {
  if (agentConfirming.value) return;
  agentDialogVisible.value = false;
  agentCompanies.value = [];
  userStore.clearSession();
  if (captchaEnabled.value) {
    getCode();
  }
};

/**
 * 身份选择确认：
 * - 个人登录：直接走正常登录后续
 * - 经办人登录：先调 switchAgentLogin(agentId)，成功后再走后续
 */
const handleAgentConfirm = async (payload: { loginType: 'personal' | 'agent'; agentId?: string | number; company?: LoginUserAgentItem }) => {
  if (agentConfirming.value) return;

  if (payload.loginType === 'personal') {
    agentDialogVisible.value = false;
    agentCompanies.value = [];
    await continueAfterLogin();
    return;
  }

  if (payload.agentId === undefined || payload.agentId === null || payload.agentId === '') {
    ElMessage.warning('请选择企业');
    return;
  }

  agentConfirming.value = true;
  const [err, res] = await to(switchAgentLogin(payload.agentId));
  agentConfirming.value = false;
  if (err) {
    ElMessage.error(String(err));
    return;
  }

  // 切换成功后若返回新 token，刷新本地会话
  const token = res?.data?.access_token;
  if (token) {
    setToken(token);
    userStore.token = token;
  }

  agentDialogVisible.value = false;
  agentCompanies.value = [];
  await continueAfterLogin();
};

const getCode = async () => {
  const res = await getCodeImg();
  const { data } = res;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    loginForm.value.code = '';
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    loginForm.value.uuid = data.uuid;
  }
};

const getLoginData = () => {
  const tenantId = localStorage.getItem('tenantId');
  const username = localStorage.getItem('username');
  const password = localStorage.getItem('password');
  const rememberMe = localStorage.getItem('rememberMe');
  loginForm.value = {
    tenantId: tenantId === null ? String(loginForm.value.tenantId) : tenantId,
    username: username === null ? String(loginForm.value.username) : username,
    password: password === null ? String(loginForm.value.password) : String(password),
    rememberMe: rememberMe === null ? false : Boolean(rememberMe),
    code: loginForm.value.code,
    uuid: loginForm.value.uuid
  } as LoginData;
};

const initTenantList = async () => {
  const { data } = await getTenantList(false);
  tenantEnabled.value = data.tenantEnabled === undefined ? true : data.tenantEnabled;
  if (tenantEnabled.value) {
    tenantList.value = data.voList;
    if (tenantList.value != null && tenantList.value.length !== 0) {
      loginForm.value.tenantId = tenantList.value[0].tenantId;
    }
  }
};

const handleForgotPassword = () => {
  ElMessage.info(t('login.forgotPasswordTip'));
};

/**
 * 点击“用户服务协议”：查询协议接口（status=1、configFileType=1 用户服务协议），
 * 使用接口返回的 ossIdFileUrl（store 已改写为同源地址）在弹窗内在线预览：
 * PDF 由 FileViewer → PdfViewer 用 pdf.js 逐页渲染，Word 由 DocxViewer 渲染
 */
const handleAgreement = async () => {
  if (agreementQuerying.value) return;
  agreementQuerying.value = true;
  try {
    const agreement = await websiteStore.queryAgreementFile(1, 1);
    if (!agreement?.fileUrl) {
      ElMessage.warning('《用户服务协议》暂未上传或未启用，请联系平台管理员');
      return;
    }
    agreementFileUrl.value = agreement.fileUrl;
    agreementFileName.value = agreement.fileName;
    agreementPreviewVisible.value = true;
  } finally {
    agreementQuerying.value = false;
  }
};

/* 临时注释：手机登录发送验证码 / 登录
const startCountdown = () => {
  countdown.value = 60;
  countdownTimer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0 && countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }, 1000);
};

const handleSendCode = async () => {
  if (!phoneForm.value.phone) {
    ElMessage.warning(t('login.rule.phone.required'));
    return;
  }
  if (!/^1[3-9]\d{9}$/.test(phoneForm.value.phone)) {
    ElMessage.warning(t('login.rule.phone.pattern'));
    return;
  }
  if (countdown.value > 0) {
    return;
  }

  slideVerifyVisible.value = true;
};

const onSlideVerifySuccess = async () => {
  // TODO: 调用发送验证码接口，可携带滑块验证结果
  ElMessage.success(t('login.sendCodeSuccess'));
  startCountdown();
};

const handlePhoneLogin = () => {
  phoneLoginRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    phoneLoading.value = true;
    try {
      // TODO: 调用手机验证码登录接口
      ElMessage.info(t('login.phoneLoginTip'));
    } finally {
      phoneLoading.value = false;
    }
  });
};
*/

onMounted(() => {
  getCode();
  initTenantList();
  getLoginData();
});

onBeforeUnmount(() => {
  /* 临时注释：手机登录倒计时清理
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
  */
});
</script>

<style lang="scss" scoped>
.login {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  overflow: hidden;
}

.login-left {
  position: relative;
  flex: 0 0 65%;
  min-width: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #f7f4fe 0%, #eae2f6 48%, #f7f4fe 100%);
}

.login-logo {
  position: relative;
  z-index: 2;
  padding: 36px 48px 0;
}

.login-logo-img {
  max-height: 44px;
  max-width: 200px;
  object-fit: contain;
}

.login-illustration {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: url('@/assets/images/login-illustration.png') no-repeat left center;
  background-size: cover;
}

.login-right {
  flex: 0 0 35%;
  min-width: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.login-panel {
  width: 100%;
  max-width: 340px;
  height: 475px;
}

.login-header {
  flex-shrink: 0;
}

.title {
  margin: 0 0 32px;
  height: 33px;
  line-height: 33px;
  text-align: center;
  white-space: nowrap;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: 500;
  font-size: 24px;
  color: #262626;
  font-style: normal;
  text-transform: none;
}

.login-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  margin-bottom: 28px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 20px;
  line-height: 27px;
  font-style: normal;
  text-transform: none;
}

.login-tab {
  flex: 1;
  border: none;
  background: transparent;
  color: #999999;
  font-size: 14px;
  line-height: 38px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;

  &.active {
    color: #7c32ae;
    font-weight: 500;
    background: transparent;
  }

  &:not(.active) {
    background: #f2f2f2;
    color: #8a96a8;
  }
}

.login-form-area {
  flex-shrink: 0;
}

.login-form {
  :deep(.el-form-item) {
    margin-bottom: 20px;
  }

  :deep(.el-form-item__content) {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .el-input {
    height: 46px;

    input {
      height: 46px;
    }
  }

  .input-icon {
    width: 24px;
    height: 24px;
    margin-left: 0;
  }
}

.login-form :deep(.el-input__prefix) {
  display: flex;
  align-items: center;
  color: #8a96a8;
}

.login-form :deep(.el-input__wrapper) {
  background-color: #f8f5fe;
  border-radius: 8px;
  box-shadow: none;
  border: 1px solid #e9dcf4 !important;
  padding: 0 14px;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  border-color: rgba(124, 50, 174, 0.4);
  box-shadow: 0 0 0 2px rgba(124, 50, 174, 0.1);
}

.login-code-input {
  flex: 1;
  min-width: 0;
}

.login-code {
  flex-shrink: 0;
  width: 110px;
  height: 46px;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #e9dcf4;

  img {
    cursor: pointer;
    display: block;
    width: 100%;
    height: 46px;
    object-fit: cover;
  }
}

.send-code-btn {
  flex-shrink: 0;
  min-width: 112px;
  height: 46px;
  padding: 0 12px;
  border: 1px solid #e9dcf4;
  border-radius: 8px;
  background: #f8f5fe;
  color: #595959;
  font-size: 14px;

  &:hover:not(:disabled) {
    color: #7c32ae;
    border-color: rgba(124, 50, 174, 0.35);
    background: #f5f0fd;
  }

  &:disabled {
    color: #bfbfbf;
    background: #f5f5f5;
  }
}

.login-btn-item {
  margin-top: 12px;
  margin-bottom: 0 !important;

  :deep(.el-form-item__content) {
    display: block;
  }
}

.login-btn {
  width: 100%;
  height: 46px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 2px;
  background: #7c32ae;
  box-shadow: 0 6px 16px rgba(124, 50, 174, 0.3);

  &:hover,
  &:focus {
    background: #a36fc6;
  }
}

.login-actions {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.login-link {
  color: #7c32ae;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;
  margin-left: 32px;
  &:hover {
    color: #a36fc6;
  }
  &:nth-child(1) {
    margin-left: 0;
  }
}

.login-agreement {
  margin: 36px 0 0;
  text-align: center;
  color: #a0a8b5;
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 960px) {
  .login-left {
    display: none;
  }

  .login-right {
    flex: 1;
    min-width: 0;
    padding-top: 80px;
  }
}
</style>

<!-- 协议弹窗容器样式：与下单页协议弹窗（agreement-dialog）保持一致 -->
<style lang="scss">
.agreement-dialog.el-dialog {
  border-radius: 12px;
  overflow: hidden;

  .el-dialog__header {
    margin-right: 0;
    padding: 24px 32px 0;
    border-bottom: none;
  }

  .el-dialog__body {
    padding: 16px 32px 32px;
  }

  .el-dialog__footer {
    padding: 0 32px 24px;
  }

  .el-dialog__headerbtn {
    top: 20px;
    right: 20px;
  }
}

/* 预览区：固定视口高度；PDF（PdfViewer）内部滚动，Word 内容超出时由外层滚动 */
.agreement-dialog__content {
  height: 65vh;
  min-height: 400px;
  overflow: auto;
}

.agreement-dialog__footer {
  display: flex;
  justify-content: flex-end;
}
</style>
