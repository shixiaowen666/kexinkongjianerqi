<!--
  标题：         login.vue
  功能：         登录页
  说明：
  当前版本：     1.0
  创建信息：     Created by unknown
  修改记录：
  修改人：        郭旭东
    -  2026-09-14：临时注释手机登录 Tab 及相关逻辑
    -  2026-09-16：用户服务协议改为弹窗预览；统一使用 @trustspace/components AgreementPreview
 -->
<template>
  <div class="login-wrap">
    <div class="login-left">
      <div class="left-content">
        <h1 class="left-title">数据交易平台</h1>
        <div class="left-desc">
          <p>用户管理中心、交易中心、交易后台管理、数据产权登记系统</p>
        </div>
      </div>
    </div>
    <div class="login-right" id="formBox">
      <div class="title-box">
        <h3 class="title">LOGO数据交易平台</h3>
      </div>
      <!-- 登录类型切换 -->
      <div class="tabs">
        <div class="tab-item active">账号登录</div>
        <!-- 临时注释：手机登录 Tab
        <div :class="['tab-item', { active: loginType === 'phone' }]" @click="loginType = 'phone'">手机验证登录</div>
        -->
      </div>
      <!-- 账号登录表单 -->
      <el-form ref="loginRef" :model="loginForm" :rules="loginRules" class="login-form">
        <el-form-item prop="username">
          <el-input v-model="loginForm.username" type="text" size="large" auto-complete="off" placeholder="请输入账号">
            <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item v-if="captchaEnabled" prop="code">
          <el-input
            v-model="loginForm.code"
            size="large"
            auto-complete="off"
            placeholder="请输入验证码"
            style="width: 63%"
            @keyup.enter="handleLogin"
          >
            <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
          </el-input>
          <div class="login-code">
            <img :src="codeUrl" class="login-code-img" @click="getCode" />
          </div>
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            :type="showPassword ? 'text' : 'password'"
            size="large"
            auto-complete="off"
            placeholder="请输入密码"
            @keyup.enter="handleLogin"
          >
            <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
            <template #suffix>
              <svg-icon
                icon-class="showPassword"
                :class="['el-input__icon', 'input-icon', 'show-pwd-icon', { 'pwd-visible': showPassword }]"
                @click="showPassword = !showPassword"
              />
            </template>
          </el-input>
        </el-form-item>
        <el-form-item style="width: 100%">
          <el-button :loading="loading" size="large" type="primary" style="width: 100%" @click.prevent="handleLogin">
            <span v-if="!loading">登录</span>
            <span v-else>登录中...</span>
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 临时注释：手机登录表单
      <el-form v-else ref="phoneLoginRef" :model="phoneLoginForm" :rules="phoneLoginRules" class="login-form">
        <el-form-item prop="phone">
          <el-input
            v-model="phoneLoginForm.phone"
            type="text"
            size="large"
            auto-complete="off"
            placeholder="请输入手机号"
            @keyup.enter="handlePhoneLogin"
          >
            <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="smsCode" class="sms-code-item">
          <el-input
            v-model="phoneLoginForm.smsCode"
            size="large"
            auto-complete="off"
            placeholder="请输入验证码"
            style="width: 63%"
            @keyup.enter="handlePhoneLogin"
          >
          </el-input>
          <el-button class="sms-btn" :disabled="countdown > 0" size="large" @click="sendSmsCode">
            {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
          </el-button>
        </el-form-item>

        <el-form-item style="width: 100%">
          <el-button :loading="loading" size="large" type="primary" style="width: 100%" @click.prevent="handlePhoneLogin">
            <span v-if="!loading">登录</span>
            <span v-else>登录中...</span>
          </el-button>
        </el-form-item>
      </el-form>
      -->

      <!-- 底部链接区 -->
      <div class="login-footer">
        <a class="link-type" @click="goRegister">立即注册</a>
        <span class="divider">|</span>
        <a class="link-type" href="javascript:;">忘记密码</a>
      </div>
      <p class="agreement-text">
        注册登录即表示同意《<a href="javascript:;" class="link-type" @click.prevent="handleAgreement">用户服务协议</a>》
      </p>
    </div>
    <!-- 用户服务协议预览弹窗 -->
    <AgreementPreview v-model="agreementPreviewVisible" />
  </div>
</template>

<script setup lang="ts">
import { getCodeImg, getTenantList, getInfo as fetchUserInfo } from '@/api/login';
import { authRouterUrl } from '@/api/system/social/auth';
import { useUserStore } from '@/store/modules/user';
import { LoginData, TenantVO } from '@/api/types';
import { to } from 'await-to-js';
import { HttpStatus } from '@/enums/RespEnum';
import { useI18n } from 'vue-i18n';
import { ElMessage } from 'element-plus';
import { AgreementPreview } from '@trustspace/components';
import { accessibleAdminEnds } from '@/utils/trustspace/adminEnd';

/** 用户服务协议预览弹窗显隐 */
const agreementPreviewVisible = ref(false);

/** 打开用户服务协议预览 */
const handleAgreement = () => {
  agreementPreviewVisible.value = true;
};

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 登录类型：account / phone
// const loginType = ref('account'); // 临时注释：手机登录
// 密码显示/隐藏
const showPassword = ref(false);

const title = import.meta.env.VITE_APP_TITLE;
const userStore = useUserStore();
const router = useRouter();
const { t } = useI18n();

// 账号登录表单
const loginForm = ref<LoginData>({
  tenantId: '000000',
  username: 'admin',
  password: 'admin123',
  rememberMe: false,
  code: '',
  uuid: ''
} as LoginData);

/* 临时注释：手机登录表单与校验
// 手机验证码登录表单
const phoneLoginForm = ref({
  phone: '',
  smsCode: ''
});

// 手机号校验规则
const validatePhone = (rule: any, value: string, callback: any) => {
  if (!value) {
    callback(new Error('请输入手机号'));
  } else if (!/^1[3-9]\d{9}$/.test(value)) {
    callback(new Error('请输入正确的手机号码'));
  } else {
    callback();
  }
};

const phoneLoginRules: ElFormRules = {
  phone: [{ required: true, validator: validatePhone, trigger: 'blur' }],
  smsCode: [{ required: true, trigger: 'blur', message: '请输入验证码' }]
};
*/

const loginRules: ElFormRules = {
  tenantId: [{ required: true, trigger: 'blur', message: t('login.rule.tenantId.required') }],
  username: [{ required: true, trigger: 'blur', message: t('login.rule.username.required') }],
  password: [{ required: true, trigger: 'blur', message: t('login.rule.password.required') }],
  code: [{ required: true, trigger: 'change', message: t('login.rule.code.required') }]
};

const codeUrl = ref('');
const loading = ref(false);
// 验证码开关
const captchaEnabled = ref(true);
// 租户开关
const tenantEnabled = ref(true);

// 注册开关
const register = ref(false);
const redirect = ref('/');
const loginRef = ref<ElFormInstance>();
/* 临时注释：手机登录相关逻辑
// 手机登录表单ref
const phoneLoginRef = ref<ElFormInstance>();

// 验证码倒计时
const countdown = ref(0);
let countdownTimer: ReturnType<typeof setInterval> | null = null;

// 发送短信验证码
const sendSmsCode = async () => {
  if (countdown.value > 0) return;
  if (!phoneLoginForm.value.phone) {
    ElMessage.warning('请先输入手机号');
    return;
  }
  // TODO: 调用发送短信验证码接口
  ElMessage.success('验证码已发送（模拟）');
  countdown.value = 60;
  countdownTimer = setInterval(() => {
    countdown.value--;
    if (countdown.value <= 0) {
      clearInterval(countdownTimer!);
      countdownTimer = null;
    }
  }, 1000);
};

// 手机验证码登录
const handlePhoneLogin = () => {
  phoneLoginRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      loading.value = true;
      // TODO: 调用手机验证码登录接口
      setTimeout(() => {
        loading.value = false;
      }, 1000);
    }
  });
};
*/

// 租户列表
const tenantList = ref<TenantVO[]>([]);

watch(
  () => router.currentRoute.value,
  (newRoute: any) => {
    redirect.value = newRoute.query && newRoute.query.redirect && decodeURIComponent(newRoute.query.redirect);
  },
  { immediate: true }
);

const handleLogin = () => {
  loginRef.value?.validate(async (valid: boolean, fields: any) => {
    if (valid) {
      loading.value = true;
      // 勾选了需要记住密码设置在 localStorage 中设置记住用户名和密码
      if (loginForm.value.rememberMe) {
        localStorage.setItem('tenantId', String(loginForm.value.tenantId));
        localStorage.setItem('username', String(loginForm.value.username));
        localStorage.setItem('password', String(loginForm.value.password));
        localStorage.setItem('rememberMe', String(loginForm.value.rememberMe));
      } else {
        // 否则移除
        localStorage.removeItem('tenantId');
        localStorage.removeItem('username');
        localStorage.removeItem('password');
        localStorage.removeItem('rememberMe');
      }
      // 调用action的登录方法
      const [err] = await to(userStore.login(loginForm.value));
      if (!err) {
        let redirectUrl = redirect.value || '/';
        // 二期：无显式回跳（或回跳到一期总门户根）时，按权限落到可进入的管理端工作台；无管理端权限（门户用户）仍回总门户
        // 注意：直接调接口而不写 userStore，保持 roles 为空，让 permission.ts 首跳时正常走 getInfo + loadMySpaces + generateRoutes
        if (redirectUrl === '/' || redirectUrl.startsWith('/portal')) {
          const [infoErr, infoRes] = await to(fetchUserInfo());
          if (!infoErr && infoRes) {
            const ends = accessibleAdminEnds(infoRes.data.permissions || []);
            if (ends.length > 0) redirectUrl = ends[0].workbenchPath;
          }
        }
        await router.push(redirectUrl);
        loading.value = false;
      } else {
        loading.value = false;
        // 重新获取验证码
        if (captchaEnabled.value) {
          await getCode();
        }
      }
    } else {
      console.log('error submit!', fields);
    }
  });
};

/**
 * 获取验证码
 */
const getCode = async () => {
  const res = await getCodeImg();
  const { data } = res;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    // 刷新验证码时清空输入框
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
    rememberMe: rememberMe === null ? false : Boolean(rememberMe)
  } as LoginData;
};

/**
 * 获取租户列表
 */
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

// 注册页
const goRegister = () => {
  router.replace('/register');
};
onMounted(() => {
  getCode();
  // initTenantList();
  getLoginData();
});
</script>

<style lang="scss" scoped>
.login-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  width: 100vw;
  position: fixed;
  top: 0;
  left: 0;
  background-image: url('../assets/images/loginBg.png');
  background-size: cover;
  background-position: center;
}
.login-left {
  flex: 1;
  height: 100%;
  background-size: cover;
  background-position: center;
  display: flex;
  justify-content: center;
  .left-content {
    text-align: center;

    .left-title {
      font-size: 36px;
      font-weight: normal;
      margin-top: 120px;
      margin-bottom: 10px;
      letter-spacing: 4px;
    }

    .left-desc {
      p {
        font-size: 18px;
        color: rgba(4, 17, 59, 0.86);
        letter-spacing: 2px;
      }
    }
  }
}
.login-right {
  height: 100%;
  background: rgba(255, 255, 255, 0.7);
  min-width: 500px;
  width: 35%;
  .title-box {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 136px;
    .title {
      margin: 0px auto;
      text-align: center;
      color: var(--el-text-color-primary);
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    :deep(.lang-select--style) {
      line-height: 0;
      color: var(--el-text-color-secondary);
    }
  }
  .tabs {
    display: flex;
    justify-content: center;
    margin-bottom: 30px;
    margin-top: 110px;
  }
  .tab-item {
    padding: 0 32px;
    height: 50px;
    line-height: 50px;
    text-align: center;
    cursor: pointer;
    color: #999;
    border-radius: 4px;
    transition: all 0.3s;
    background: #f2f2f2;
  }

  .tab-item.active {
    color: #177ffe;
    background: #ffffff;
  }

  .login-footer {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 16px;
    margin-top: 39px;
    font-size: 14px;

    .link-type {
      color: #177fff;
      text-decoration: none;
      font-size: 16px;
      &:hover {
        text-decoration: underline;
      }
    }

    .divider {
      color: #dcdfe6;
    }
  }

  .agreement-text {
    text-align: center;
    margin-top: 36px;
    font-size: 16px;
    color: var(--el-text-color-secondary);

    .link-type {
      color: #177ffe;
      text-decoration: none;
      font-size: 16px;
      &:hover {
        text-decoration: underline;
      }
    }
  }
}

.login-form {
  margin: 0 auto;
  width: min(420px, 90vw);
  z-index: 1;
  .el-form-item--default {
    margin-bottom: 22px;
    &:last-child {
      margin-top: 39px;
      margin-bottom: 0px;
      .el-button {
        height: 56px;
        font-size: 16px;
      }
    }
  }
  .el-input {
    height: 56px;
    input {
      height: 56px;
    }
  }

  .input-icon {
    height: 39px;
    width: 14px;
    margin-left: 0px;
  }

  .show-pwd-icon {
    cursor: pointer;
    opacity: 0.4;
    transition: opacity 0.2s;
  }

  .pwd-visible {
    opacity: 1;
  }
}

.login-tip {
  font-size: 13px;
  text-align: center;
  color: #bfbfbf;
}

.login-form :deep(.el-input__wrapper) {
  background-color: #f7f8fa;
  box-shadow: 0 0 0 1px #f2f2f2;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
}

.login-form :deep(.el-button--primary) {
  border-radius: var(--app-radius-md);
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.25);
}

.login-form :deep(.el-button.is-circle) {
  background: rgba(15, 23, 42, 0.04);
  border: 1px solid rgba(15, 23, 42, 0.08);
  color: var(--el-text-color-regular);
}

.login-form :deep(.el-button.is-circle:hover) {
  background: rgba(59, 130, 246, 0.1);
  border-color: rgba(59, 130, 246, 0.2);
}

.login-code {
  width: calc(37% - 10px);
  height: 56px;
  float: right;
  margin-left: 10px;
  box-sizing: border-box;
  border-radius: var(--app-radius-sm);
  overflow: hidden;
  background: rgba(255, 255, 255, 0.9);
  border: none;

  img {
    cursor: pointer;
    vertical-align: middle;
    display: block;
    width: 100%;
    height: 56px;
    object-fit: cover;
  }
}
.sms-code-item {
  background: #f2f2f2;
  border-radius: var(--el-input-border-radius, var(--el-border-radius-base));

  :deep(.el-input__wrapper) {
    box-shadow: none;
    height: 54px;
    margin-top: 1px;
  }
}
.sms-btn {
  width: 37% !important;
  height: 54px !important;
  margin-top: 1px;
  float: right;
  background: #efefef;
  border-radius: 0px 0px 0px 0px;
  border: 1px solid #f2f2f2;
  border-radius: var(--el-input-border-radius, var(--el-border-radius-base));
  &:hover:not(:disabled) {
    // color: #177FFE;
    // background-color: #ecf5ff;
    // border-color: #a0cfff;
  }

  &:disabled {
    background-color: #f5f7fa;
    border-color: #e4e7ed;
    color: #c0c4cc;
    cursor: not-allowed;
  }
}

.el-login-footer {
  height: 40px;
  line-height: 40px;
  position: fixed;
  bottom: 0;
  width: 100%;
  text-align: center;
  color: rgba(255, 255, 255, 0.75);
  font-family: Arial, serif;
  font-size: 12px;
  letter-spacing: 1px;
}

.login-code-img {
  height: 40px;
  padding-left: 0;
}

:global(html.dark) {
  .login-form {
    background: rgba(17, 24, 39, 0.9);
    border-color: rgba(148, 163, 184, 0.2);
  }

  .login-form :deep(.el-input__wrapper) {
    background-color: rgba(17, 24, 39, 0.7);
  }

  .login-form :deep(.el-button.is-circle) {
    background: rgba(148, 163, 184, 0.12);
    border-color: rgba(148, 163, 184, 0.25);
    color: #e5e7eb;
  }

  .el-login-footer {
    color: rgba(226, 232, 240, 0.65);
  }
}
</style>
