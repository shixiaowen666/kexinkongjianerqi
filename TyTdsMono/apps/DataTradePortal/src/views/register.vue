<!--
  标题：         register.vue
  功能：         注册页
  说明：         与数据交易平台账号注册逻辑一致，对接 data-trade/user/userAdd
  当前版本：     1.1
  创建信息：     Created by 纪计伟 2026-06-29
  修改记录：
  修改人：        纪计伟
    -  2026-06-30：添加滑块验证码代码调整
  修改人：        郭旭东
    -  2026-09-03：接通注册接口，对齐数据交易平台
    -  2026-09-13：邮箱改用禁止汉字的正则校验规则（与交易平台一致）
    -  2026-09-22：账号名校验对齐后端；注册失败不再重复 ElMessage（拦截器已提示）
    -  2026-09-22：账号名禁止中文/特殊字符，长度改为 5-18 位
    -  2026-09-22：密码长度失焦校验改为 5-30 位
    -  2026-09-23：「账号名称」改为「账号」，移除邮箱字段
  修改人：        yaolei
    -  2026-10-20：验证码发送接口接入
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
 -->
<template>
  <div class="register">
    <button type="button" class="back-btn" aria-label="返回登录" @click="handleBackLogin">
      <el-icon><ArrowLeft /></el-icon>
    </button>

    <div class="register-container">
      <div class="title">注册</div>

      <el-form ref="registerRef" :model="registerForm" :rules="registerRules" label-width="96px" label-position="right" class="register-form">
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="registerForm.phone" type="text" size="large" auto-complete="off" placeholder="请输入你的手机号" />
        </el-form-item>

        <el-form-item label="验证码" prop="smsCode">
          <div class="code-row">
            <el-input v-model="registerForm.smsCode" type="text" size="large" auto-complete="off" placeholder="请输入验证码" class="code-input" />
            <el-button class="send-code-btn" size="large" :loading="sendingCode" :disabled="sendCodeDisabled" @click="handleSendCode">
              {{ sendCodeText }}
            </el-button>
          </div>
        </el-form-item>

        <el-form-item label="账号" prop="username">
          <el-input v-model="registerForm.username" type="text" size="large" auto-complete="off" placeholder="请输入账号" />
        </el-form-item>

        <el-form-item label="设置密码" prop="password">
          <el-input
            v-model="registerForm.password"
            type="password"
            size="large"
            auto-complete="off"
            show-password
            placeholder="5-30位密码，需包含大小写、数字与符号"
            maxlength="30"
            @keyup.enter="handleRegister"
          />
        </el-form-item>

        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            size="large"
            auto-complete="off"
            show-password
            placeholder="请确认你的密码"
            maxlength="30"
            @keyup.enter="handleRegister"
          />
        </el-form-item>

        <el-form-item class="submit-item">
          <el-button :loading="loading" size="large" type="primary" class="submit-btn" @click.prevent="handleRegister">
            <span v-if="!loading">注册</span>
            <span v-else>注册中...</span>
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <SlideVerify v-model="slideVerifyVisible" @success="handleSlideVerifySuccess" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onBeforeUnmount } from 'vue';
import { ElMessage, ElForm, ElFormRules } from 'element-plus';
import { useRouter } from 'vue-router';
import { ArrowLeft } from '@element-plus/icons-vue';
import { to } from 'await-to-js';
import { getSmsCode } from '@/api/login';
import { registerUser } from '@/api/register';
import SlideVerify from '@/components/SlideVerify/index.vue';

const router = useRouter();
const loading = ref(false);
const registerRef = ref<InstanceType<typeof ElForm>>();
const countdown = ref(0);
const sendingCode = ref(false);
const slideVerifyVisible = ref(false);
let countdownTimer: ReturnType<typeof setInterval> | null = null;

const registerForm = reactive({
  phone: '',
  smsCode: '',
  username: '',
  password: '',
  confirmPassword: ''
});

const registerRules: ElFormRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号格式', trigger: 'blur' }
  ],
  smsCode: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
  username: [
    { required: true, message: '请输入账号', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        const username = String(value ?? '').trim();
        if (!username) {
          callback();
          return;
        }
        if (/[\u4e00-\u9fff]/.test(username)) {
          callback(new Error('账号不允许输入中文'));
          return;
        }
        if (!/^[a-zA-Z0-9]+$/.test(username)) {
          callback(new Error('账号不允许输入特殊字符'));
          return;
        }
        if (username.length < 5 || username.length > 18) {
          callback(new Error('账号长度须为5-18位'));
          return;
        }
        callback();
      },
      trigger: 'blur'
    }
  ],
  password: [
    { required: true, message: '请设置密码', trigger: 'blur' },
    { min: 5, max: 30, message: '密码长度须为5-30位', trigger: 'blur' },
    {
      pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).+$/,
      message: '密码必须包含大小写字母、数字和特殊符号',
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== registerForm.password) {
          callback(new Error('两次输入的密码不一致'));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ]
};

const sendCodeDisabled = computed(() => countdown.value > 0 || sendingCode.value);
const sendCodeText = computed(() => (countdown.value > 0 ? `${countdown.value}s` : '发送验证码'));

const handleBackLogin = () => {
  router.push('/login');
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
  if (!registerForm.phone) {
    ElMessage.warning('请先输入手机号');
    return;
  }
  if (!/^1[3-9]\d{9}$/.test(registerForm.phone)) {
    ElMessage.warning('请输入正确的手机号格式');
    registerRef.value?.validateField('phone');
    return;
  }
  if (countdown.value > 0 || sendingCode.value) {
    return;
  }

  slideVerifyVisible.value = true;
};

/** 滑块通过后发送短信验证码，失败不进入倒计时 */
const handleSlideVerifySuccess = async () => {
  if (sendingCode.value || countdown.value > 0) {
    return;
  }
  sendingCode.value = true;
  const [err] = await to(getSmsCode(registerForm.phone.trim()));
  sendingCode.value = false;
  if (err) {
    return;
  }
  ElMessage.success('验证码已发送');
  startCountdown();
};

const handleRegister = () => {
  registerRef.value?.validate(async (valid) => {
    if (!valid) {
      return;
    }

    loading.value = true;
    const [err] = await to(
      registerUser({
        phonenumber: registerForm.phone,
        smsCode: registerForm.smsCode,
        userName: registerForm.username,
        password: registerForm.password,
        confirmPassword: registerForm.confirmPassword
      })
    );
    loading.value = false;

    // 业务失败时全局 request 拦截器已弹 Message，此处不再重复提示
    if (err) {
      return;
    }

    ElMessage.success('注册成功！即将跳转到登录页');
    setTimeout(() => {
      router.push('/login');
    }, 1000);
  });
};

onBeforeUnmount(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
});
</script>

<style lang="scss" scoped>
.register {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 80px 24px 48px;
  background: #ffffff;
}

.back-btn {
  position: absolute;
  top: 32px;
  left: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px dashed #d7c1e6;
  border-radius: 6px;
  background: transparent;
  color: #595959;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    color: #7c32ae;
    border-color: #7c32ae;
  }
}

.register-container {
  width: 100%;
  max-width: 640px;
}

.title {
  margin: 0 0 40px;
  text-align: center;
  font-size: 24px;
  font-weight: 600;
  color: #262626;
  line-height: 33px;
}

.register-form {
  :deep(.el-form-item) {
    margin-bottom: 24px;
  }

  :deep(.el-form-item__label) {
    padding-right: 16px;
    color: #262626;
    font-size: 14px;
    line-height: 46px;
  }

  :deep(.el-form-item__label::before) {
    margin-right: 2px;
  }

  :deep(.el-form-item__content) {
    line-height: 46px;
  }

  .el-input {
    height: 46px;

    input {
      height: 46px;
    }
  }
}

.register-form :deep(.el-input__wrapper) {
  background-color: #f8f5fe;
  border-radius: 8px;
  box-shadow: none;
  border: 1px solid #e9dcf4;
  padding: 0 14px;
}

.register-form :deep(.el-input__wrapper.is-focus) {
  border-color: rgba(124, 50, 174, 0.4);
  box-shadow: 0 0 0 2px rgba(124, 50, 174, 0.1);
}

.code-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.code-input {
  flex: 1;
  min-width: 0;
}

.send-code-btn {
  flex-shrink: 0;
  min-width: 112px;
  height: 46px;
  padding: 0 16px;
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

.submit-item {
  margin-top: 8px;
  margin-bottom: 0 !important;

  :deep(.el-form-item__content) {
    margin-left: 96px !important;
  }
}

.submit-btn {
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
    background: #965bbe;
  }
}

@media (max-width: 640px) {
  .back-btn {
    top: 20px;
    left: 20px;
  }

  .register-form {
    :deep(.el-form-item) {
      flex-direction: column;
    }

    :deep(.el-form-item__label) {
      justify-content: flex-start;
      line-height: 32px;
      padding-bottom: 4px;
    }

    :deep(.el-form-item__content) {
      margin-left: 0 !important;
    }
  }

  .submit-item :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }
}
</style>
