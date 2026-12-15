<!--
  标题：         register.vue
  功能：         账号注册页
  说明：
  当前版本：     1.0
  创建信息：     Created by unknown
  修改记录：
  修改人：        郭旭东
    -  2026-09-16：用户服务协议改为弹窗预览；统一使用 @trustspace/components AgreementPreview
  修改人：        沈鑫
    -  2026-11-09：注册表单校验提示细化，补充具体字段名称
-->
<template>
  <div class="login-wrap">
    <div class="login-content">
      <!-- 返回按钮 -->
      <div class="back-btn" @click="goBack">
        <svg-icon icon-class="registerBack" class="back-icon" />
      </div>

      <div class="title-box">
        <h3 class="title">账号注册</h3>
      </div>

      <el-form ref="registerRef" :model="registerForm" :rules="registerRules" class="register-form">
        <el-form-item prop="tenantId" label="单位名称">
          <el-input v-model="registerForm.tenantId" size="large" auto-complete="off" placeholder="请输入单位名称"> </el-input>
        </el-form-item>
        <el-form-item prop="username" label="账号名称">
          <el-input v-model="registerForm.username" type="text" size="large" auto-complete="off" placeholder="请输入账号名称"> </el-input>
        </el-form-item>
        <el-form-item prop="nickname" label="用户名称">
          <el-input
            v-model="registerForm.nickname"
            type="text"
            size="large"
            auto-complete="off"
            placeholder="请输入用户名称"
            @keyup.enter="handleRegister"
          >
          </el-input>
        </el-form-item>
        <el-form-item prop="password" label="设置密码">
          <el-input
            v-model="registerForm.password"
            type="password"
            size="large"
            auto-complete="off"
            placeholder="请输入密码"
            @keyup.enter="handleRegister"
          >
          </el-input>
        </el-form-item>
        <el-form-item prop="confirmPassword" label="确认密码">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            size="large"
            auto-complete="off"
            placeholder="请再次输入密码"
            @keyup.enter="handleRegister"
          >
          </el-input>
        </el-form-item>
        <el-form-item prop="phone" label="手机号">
          <el-input
            v-model="registerForm.phone"
            type="text"
            size="large"
            auto-complete="off"
            placeholder="请输入手机号"
            @keyup.enter="handleRegister"
          >
          </el-input>
        </el-form-item>
        <el-form-item prop="email" label="邮箱">
          <el-input v-model="registerForm.email" type="text" size="large" auto-complete="off" placeholder="请输入邮箱" @keyup.enter="handleRegister">
          </el-input>
        </el-form-item>

        <el-form-item class="btn-row register-btn">
          <el-button :loading="loading" size="large" type="primary" style="width: 100%" @click.prevent="handleRegister">
            <span v-if="!loading">注册</span>
            <span v-else>注册中...</span>
          </el-button>
        </el-form-item>
        <el-form-item class="btn-row">
          <router-link to="/login" class="login-link">返回登录</router-link>
        </el-form-item>
      </el-form>

      <p class="agreement-text">注册登录即表示同意《<a href="javascript:;" class="link-type" @click.prevent="handleAgreement">用户服务协议</a>》</p>
    </div>
    <!-- 用户服务协议预览弹窗 -->
    <AgreementPreview v-model="agreementPreviewVisible" />
  </div>
</template>

<script setup lang="ts">
import { getCurrentInstance, ComponentInternalInstance, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessageBox, FormRules, FormInstance } from 'element-plus';
import { getCodeImg, register, getTenantList } from '@/api/login';
import { RegisterForm, TenantVO } from '@/api/types';
import { to } from 'await-to-js';
import { useI18n } from 'vue-i18n';
import { AgreementPreview } from '@trustspace/components';

/** 用户服务协议预览弹窗显隐 */
const agreementPreviewVisible = ref(false);

/** 打开用户服务协议预览 */
const handleAgreement = () => {
  agreementPreviewVisible.value = true;
};

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const router = useRouter();

const { t } = useI18n();

const goBack = () => {
  router.push('/login');
};

const registerForm = ref<RegisterForm>({
  tenantId: '',
  username: '',
  password: '',
  confirmPassword: '',
  code: '',
  uuid: '',
  userType: 'sys_user',
  nickname: '',
  phone: '',
  email: ''
} as RegisterForm);

// 租户开关
const tenantEnabled = ref(true);

const equalToPassword = (rule: any, value: string, callback: any) => {
  if (registerForm.value.password !== value) {
    callback(new Error(t('register.rule.confirmPassword.equalToPassword')));
  } else {
    callback();
  }
};

// 邮箱校验规则
const validateEmail = (rule: any, value: string, callback: any) => {
  if (!value) {
    callback();
    return;
  }
  const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailReg.test(value)) {
    callback(new Error('请输入正确的邮箱地址'));
  } else {
    callback();
  }
};

// 手机号校验规则
const validatePhone = (rule: any, value: string, callback: any) => {
  if (!value) {
    callback();
    return;
  }
  if (!/^1[3-9]\d{9}$/.test(value)) {
    callback(new Error('请输入正确的手机号码'));
  } else {
    callback();
  }
};

// 校验提示需带具体字段名称，便于用户定位未填项
const registerRules: FormRules = {
  tenantId: [{ required: true, trigger: 'blur', message: '请输入单位名称' }],
  nickname: [{ required: true, trigger: 'blur', message: '请输入用户名称' }],
  username: [
    { required: true, trigger: 'blur', message: '请输入账号名称' },
    { min: 2, max: 20, message: t('register.rule.username.length', { min: 2, max: 20 }), trigger: 'blur' }
  ],
  password: [
    { required: true, trigger: 'blur', message: '请输入密码' },
    { min: 5, max: 20, message: t('register.rule.password.length', { min: 5, max: 20 }), trigger: 'blur' },
    { pattern: /^[^<>"'|\\]+$/, message: t('register.rule.password.pattern', { strings: '< > " \' \\ |' }), trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, trigger: 'blur', message: '请再次输入密码' },
    { required: true, validator: equalToPassword, trigger: 'blur' }
  ],
  code: [{ required: true, trigger: 'change', message: '请输入验证码' }],
  phone: [{ validator: validatePhone, trigger: 'blur' }],
  email: [{ validator: validateEmail, trigger: 'blur' }]
};

const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
const registerRef = ref<FormInstance>();
// 租户列表
const tenantList = ref<TenantVO[]>([]);

const handleRegister = () => {
  registerRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      loading.value = true;
      const [err] = await to(register(registerForm.value));
      if (!err) {
        const username = registerForm.value.username;
        await ElMessageBox.alert('<span style="color: red; ">' + t('register.registerSuccess', { username }) + '</font>', '系统提示', {
          app: undefined,
          dangerouslyUseHTMLString: true,
          type: 'success'
        });
        await router.push('/login');
      } else {
        loading.value = false;
        if (captchaEnabled.value) {
          getCode();
        }
      }
    }
  });
};

const getCode = async () => {
  const res = await getCodeImg();
  const { data } = res;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    registerForm.value.uuid = data.uuid;
  }
};

const initTenantList = async () => {
  const { data } = await getTenantList(false);
  tenantEnabled.value = data.tenantEnabled === undefined ? true : data.tenantEnabled;
  if (tenantEnabled.value) {
    tenantList.value = data.voList;
    if (tenantList.value != null && tenantList.value.length !== 0) {
      registerForm.value.tenantId = tenantList.value[0].tenantId;
    }
  }
};

onMounted(() => {
  getCode();
  initTenantList();
});
</script>

<style lang="scss" scoped>
// 复用登录页布局：login-wrap
.login-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  width: 100vw;
  position: fixed;
  top: 0;
  left: 0;
}

.login-content {
  position: relative;
  width: 100%;
  min-width: 480px;
  height: 100%;
  background: #ffffff;
  padding: 0 60px;
  box-sizing: border-box;
  overflow-y: auto;
}

.back-btn {
  position: absolute;
  top: 24px;
  left: 24px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  opacity: 0.45;

  &:hover {
    opacity: 1;
  }

  .back-icon {
    width: 20px;
    height: 20px;
  }
}

.title-box {
  margin-top: 60px;

  .title {
    margin: 0;
    text-align: center;
    color: var(--el-text-color-primary);
    font-weight: 600;
    letter-spacing: 0.5px;
    font-size: 24px;
  }
}

.register-form {
  margin: 40px auto 0;
  width: 676px;
  z-index: 1;

  .el-form-item--default {
    margin-bottom: 29px;
    position: relative;
    width: 676px;
    &.btn-row {
      margin-top: 16px;
      margin-bottom: 8px;
      margin-left: 150px;
      width: 476px;
      height: 56px;
      line-height: 56px;
      font-size: 16px;
      &.register-btn {
        margin-top: 90px;
        .el-button--large {
          height: 56px;
        }
      }
      .el-button {
        font-size: 16px;
      }
    }
  }

  :deep(.el-form-item__label) {
    font-size: 13px;
    color: var(--el-text-color-regular);
    line-height: 36px;
    padding-right: 4px;
    text-align: right;
    width: 90px;
    margin-right: 23px;
    &.is-required::before {
      color: #f56c6c;
      margin-right: 2px;
    }

    &:not(.is-required)::before {
      content: '';
      display: inline-block;
      width: 7.6px;
      margin-right: 2px;
    }
  }

  .el-input {
    height: 36px;
    width: 586px;
    input {
      height: 36px;
    }
  }

  :deep(.el-input__wrapper) {
    background-color: #f7f8fa;
    box-shadow: none;
    border-radius: 4px;

    input {
      &::placeholder {
        color: #c0c4cc;
      }
    }
  }

  .input-icon {
    height: 28px;
    width: 14px;
    margin-left: 2px;
  }

  .login-link {
    display: block;
    width: 100%;
    height: 56px;
    line-height: 54px;
    text-align: center;
    color: #177ffe;
    border: 1px solid #177ffe;
    border-radius: 4px;
    font-size: 16px;
    text-decoration: none;
    transition: all 0.3s;

    &:hover {
      border-color: #177ffe;
      background-color: #f0f7ff;
    }
  }
}

.agreement-text {
  text-align: center;
  margin-top: 16px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  padding-left: 80px;
  .link-type {
    color: #177ffe;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

.register-code-img {
  height: 40px;
  padding-left: 12px;
}
</style>
