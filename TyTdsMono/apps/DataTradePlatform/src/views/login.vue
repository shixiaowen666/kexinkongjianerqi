<!--
  标题：         login.vue
  功能：         登录页页
  说明：
  当前版本：     1.1
  创建信息：     Created by 纪计伟 2026-06-29
  修改记录：
  修改人：        纪计伟
    -  2026-06-30：添加滑块验证码代码调整
  修改人：        Cursor
    -  2026-08-12：经办人 isAgent 登录弹窗分流（暂不继续后续接口）
  修改人：        郭旭东
    -  2026-09-14：临时注释手机登录 Tab 及相关逻辑
    -  2026-09-16：用户服务协议改为 AgreementPreview 弹窗预览
    -  2026-09-24：用户服务协议改为 templates(status=1,configFileType=1) + FileViewer(ossId) 预览
    -  2026-09-30：恢复手机登录 Tab 及相关逻辑
    -  2026-09-30：对接短信验证码发送与短信登录
  修改人：        沈鑫
    -  2026-10-19：登录后校验企业基础信息完整性（/companyAuthApply/needSupply），
                   需补充时弹窗引导至 /user/profile 完善并提交认证申请
    -  2026-10-21：needSupply 返回 applyId；补充引导不区分提供方/使用方，
                   统一跳企业认证向导补充模式（/accountVerification/enterpriseEntityVerification）
    -  2026-12-03：needSupply 时登录页改为直接跳转企业认证向导补充模式，
                   数据迁移提示弹窗改由向导页进入后展示（文案：温馨提示/新旧平台数据迁移）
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
            <button type="button" class="login-tab" :class="{ active: loginMode === 'account' }" @click="loginMode = 'account'">
              {{ proxy.$t('login.accountLogin') }}
            </button>
            <button type="button" class="login-tab" :class="{ active: loginMode === 'phone' }" @click="loginMode = 'phone'">
              {{ proxy.$t('login.phoneLogin') }}
            </button>
          </div>
        </div>

        <div class="login-form-area">
          <el-form v-show="loginMode === 'account'" ref="loginRef" :model="loginForm" :rules="loginRules" class="login-form">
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
              <el-button class="send-code-btn" size="large" :loading="sendingCode" :disabled="sendCodeDisabled" @click="handleSendCode">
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

    <SlideVerify v-model="slideVerifyVisible" @success="onSlideVerifySuccess" />
    <AgentLoginDialog
      v-model="agentDialogVisible"
      :companies="agentCompanies"
      :confirming="agentConfirming"
      @close="handleAgentDialogClose"
      @confirm="handleAgentConfirm"
    />
    <!-- 用户服务协议预览弹窗：按 ossId 鉴权预览 -->
    <FileViewer v-model="agreementPreviewVisible" :oss-id="agreementOssId" :file-name="agreementFileName" :show-download="true" />
  </div>
</template>

<script setup lang="ts">
import { getCodeImg, getSmsCode, getTenantList, switchAgentLogin } from '@/api/login';
import { authRouterUrl } from '@/api/system/social/auth';
import { useUserStore } from '@/store/modules/user';
import { LoginData, LoginUserAgentItem, TenantVO } from '@/api/types';
import { to } from 'await-to-js';
import { HttpStatus } from '@/enums/RespEnum';
import { useI18n } from 'vue-i18n';
import { resolvePostLoginPath, loadBusinessRoutes } from '@/utils/menu';
import {
  needsAccountVerification,
  needsCompanySupply,
  syncSubjectIdentityStatus,
  resolveAccountVerificationRoute,
  resolveCompanySupplyRoute
} from '@/utils/subjectIdentity';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { setToken } from '@/utils/auth';
import { fetchEnabledWebsiteAgreement, USER_AGREEMENT_CONFIG_FILE_TYPE } from '@/utils/accountVerification/templateDownload';
import logoTitle from '@/assets/logo/logoTitle.png';
import SlideVerify from '@/components/SlideVerify/index.vue';
import AgentLoginDialog from './login/components/AgentLoginDialog.vue';
import FileViewer from '@/components/FileViewer/index.vue';

/** 用户服务协议预览弹窗显隐 */
const agreementPreviewVisible = ref(false);
/** 协议文件 OSS ID */
const agreementOssId = ref<string | number>('');
/** 协议文件名（用于识别预览类型） */
const agreementFileName = ref('用户服务协议.docx');
/** 拉取协议模版中 */
const agreementLoading = ref(false);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const title = import.meta.env.VITE_APP_TITLE;
const userStore = useUserStore();
const subjectIdentityStore = useSubjectIdentityStore();
const router = useRouter();
const { t } = useI18n();

const loginMode = ref<'account' | 'phone'>('account');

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

const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
const tenantEnabled = ref(true);

const redirect = ref<string>();
const loginRef = ref<ElFormInstance>();
const phoneLoginRef = ref<ElFormInstance>();
const tenantList = ref<TenantVO[]>([]);
const phoneLoading = ref(false);
const countdown = ref(0);
const sendingCode = ref(false);
const slideVerifyVisible = ref(false);
const agentDialogVisible = ref(false);
const agentCompanies = ref<LoginUserAgentItem[]>([]);
const agentConfirming = ref(false);
let countdownTimer: ReturnType<typeof setInterval> | null = null;

const sendCodeDisabled = computed(() => countdown.value > 0 || sendingCode.value);
const sendCodeText = computed(() => (countdown.value > 0 ? `${countdown.value}s` : t('login.sendCode')));

watch(
  () => router.currentRoute.value,
  (newRoute: any) => {
    const queryRedirect = newRoute.query?.redirect;
    redirect.value = queryRedirect ? decodeURIComponent(String(queryRedirect)) : undefined;
  },
  { immediate: true }
);

/**
 * 登录成功后的统一后续流程（getInfo → 主体状态 → 路由）
 */
const continueAfterLogin = async () => {
  loading.value = true;
  const [infoErr] = await to(userStore.getInfo());
  if (infoErr) {
    await userStore.logout();
    ElMessage.error(String(infoErr));
    loading.value = false;
    if (captchaEnabled.value) {
      await getCode();
    }
    return;
  }

  /**
   * 登录后分流（顺序不可颠倒）：
   * 1. syncSubjectIdentityStatus → GET /user/status
   * 2. enrollType 为 1/2/3 → 进认证页，不调 getRouters
   * 3. enrollType 为 0 → loadBusinessRoutes → getRouters
   * 4. needSupply 为 true → 企业信息补充页（进入后由向导页弹窗提示数据迁移）；否则 → 正常首页
   */
  await syncSubjectIdentityStatus();
  if (needsAccountVerification()) {
    if (redirect.value) {
      subjectIdentityStore.setPendingRoute(router.resolve(redirect.value));
    }
    await router.push(resolveAccountVerificationRoute());
    loading.value = false;
    return;
  }
  await loadBusinessRoutes();

  // 身份信息存在未填写的必填项：直接进企业认证向导补充模式重新填写信息并认证，数据迁移提示弹窗由向导页进入后展示
  if (needsCompanySupply()) {
    // 不区分提供方/使用方，统一进企业认证向导（补充模式），并随 query 携带 applyId
    await router.push(resolveCompanySupplyRoute());
    loading.value = false;
    return;
  }

  const redirectUrl = await resolvePostLoginPath(redirect.value);
  await router.push(redirectUrl);
  loading.value = false;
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
 * 打开用户服务协议预览：
 * 查 agreements(status=1, configFileType=1) 取文件，再按 ossId 预览
 */
const handleAgreement = async () => {
  if (agreementLoading.value) return;
  agreementLoading.value = true;
  try {
    const file = await fetchEnabledWebsiteAgreement(USER_AGREEMENT_CONFIG_FILE_TYPE);
    if (!file) {
      ElMessage.warning('暂无可用的用户服务协议');
      return;
    }
    agreementOssId.value = file.ossId;
    // FileViewer 靠 fileName 识别 docx/pdf；无后缀时兜底为协议 docx
    agreementFileName.value = file.fileName || '用户服务协议.docx';
    agreementPreviewVisible.value = true;
  } catch {
    // 列表失败由请求拦截器提示
  } finally {
    agreementLoading.value = false;
  }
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
  if (countdown.value > 0 || sendingCode.value) {
    return;
  }

  slideVerifyVisible.value = true;
};

/** 滑块通过后发送短信验证码，失败不进入倒计时 */
const onSlideVerifySuccess = async () => {
  if (sendingCode.value || countdown.value > 0) {
    return;
  }
  sendingCode.value = true;
  const [err] = await to(getSmsCode(phoneForm.value.phone));
  sendingCode.value = false;
  if (err) {
    return;
  }
  ElMessage.success(t('login.sendCodeSuccess'));
  startCountdown();
};

const handlePhoneLogin = () => {
  phoneLoginRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    phoneLoading.value = true;
    subjectIdentityStore.reset();
    const [err, loginRes] = await to(
      userStore.login({
        tenantId: String(loginForm.value.tenantId || '000000'),
        phonenumber: phoneForm.value.phone,
        smsCode: phoneForm.value.smsCode,
        clientId: import.meta.env.VITE_APP_CLIENT_ID,
        grantType: 'sms'
      })
    );
    if (err) {
      phoneLoading.value = false;
      return;
    }
    if (loginRes?.isAgent === true || loginRes?.isAgent === 1 || loginRes?.isAgent === '1' || loginRes?.isAgent === 'true') {
      agentCompanies.value = loginRes.loginUserAgentList || [];
      agentDialogVisible.value = true;
      phoneLoading.value = false;
      return;
    }
    try {
      await continueAfterLogin();
    } finally {
      phoneLoading.value = false;
    }
  });
};

onMounted(() => {
  getCode();
  initTenantList();
  getLoginData();
});

onBeforeUnmount(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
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
  background: linear-gradient(180deg, #e9f5fc 0%, #d8ecfa 48%, #ebf6fd 100%);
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
    color: #177ffe;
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
  background-color: #f0f4f8;
  border-radius: 8px;
  box-shadow: none;
  border: 1px solid #e4eaf0 !important;
  padding: 0 14px;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  border-color: rgba(24, 144, 255, 0.4);
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.1);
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
  border: 1px solid #e4eaf0;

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
  border: 1px solid #e4eaf0;
  border-radius: 8px;
  background: #f0f4f8;
  color: #595959;
  font-size: 14px;

  &:hover:not(:disabled) {
    color: #177ffe;
    border-color: rgba(23, 127, 254, 0.35);
    background: #eef5ff;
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
  height: 46px !important;
  min-height: 46px !important;
  padding: 0 16px !important;
  border: none;
  border-radius: 8px !important;
  font-size: 16px !important;
  font-weight: 500;
  letter-spacing: 2px;
  background: #1890ff;
  box-shadow: 0 6px 16px rgba(24, 144, 255, 0.3);

  &:hover,
  &:focus {
    background: #40a9ff;
    transform: none !important;
    box-shadow: 0 6px 16px rgba(24, 144, 255, 0.3) !important;
  }
}

.login-actions {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.login-link {
  color: #1890ff;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;
  margin-left: 32px;
  &:hover {
    color: #40a9ff;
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
