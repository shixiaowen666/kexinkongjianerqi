export default {
  // 路由国际化
  route: {
    dashboard: 'Dashboard',
    document: 'Document'
  },
  // 登录页面国际化
  login: {
    selectPlaceholder: 'Please select/enter a company name',
    accountLogin: 'Account Login',
    phoneLogin: 'Phone Login',
    username: 'Please enter your account',
    password: 'Please enter your password',
    phone: 'Please enter your phone number',
    smsCode: 'Please enter verification code',
    login: 'Login',
    logging: 'Logging...',
    code: 'Please enter verification code',
    rememberPassword: 'Remember me',
    switchRegisterPage: 'Sign up now',
    registerNow: 'Register Now',
    forgotPassword: 'Forgot Password',
    agreementPrefix: 'By logging in, you agree to the',
    userAgreement: 'User Agreement',
    forgotPasswordTip: 'Please contact the administrator to reset your password',
    agreementTip: 'User agreement is not available yet',
    phoneLoginTip: 'Phone login is under development',
    sendCode: 'Send Code',
    sendCodeSuccess: 'Verification code sent',
    rule: {
      tenantId: {
        required: 'Please enter your tenant id'
      },
      username: {
        required: 'Please enter your account'
      },
      password: {
        required: 'Please enter your password'
      },
      code: {
        required: 'Please enter a verification code'
      },
      phone: {
        required: 'Please enter your phone number',
        pattern: 'Please enter a valid phone number'
      },
      smsCode: {
        required: 'Please enter the verification code'
      }
    },
    social: {
      wechat: 'Wechat Login',
      maxkey: 'MaxKey Login',
      topiam: 'TopIam Login',
      gitee: 'Gitee Login',
      github: 'Github Login'
    }
  },
  slideVerify: {
    title: 'Security Verification',
    tip: 'Drag to complete the puzzle above',
    success: 'Verified',
    retry: 'Verification failed, tap to retry',
    refresh: 'Refresh image',
    loading: 'Loading...'
  },
  // 注册页面国际化
  register: {
    selectPlaceholder: 'Please select/enter a company name',
    username: 'Username',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    register: 'Register',
    registering: 'Registering...',
    registerSuccess: 'Congratulations, your {username} account has been registered!',
    code: 'Verification Code',
    switchLoginPage: 'Log in with an existing account',
    rule: {
      tenantId: {
        required: 'Please enter your tenant id'
      },
      username: {
        required: 'Please enter your account',
        length: 'The length of the user account must be between {min} and {max}'
      },
      password: {
        required: 'Please enter your password',
        length: 'The user password must be between {min} and {max} in length',
        pattern: "Can't contain illegal characters: {strings}"
      },
      code: {
        required: 'Please enter a verification code'
      },
      confirmPassword: {
        required: 'Please enter your password again',
        equalToPassword: 'The password entered twice is inconsistent'
      }
    }
  },
  // 导航栏国际化
  navbar: {
    full: 'Full Screen',
    language: 'Language',
    dashboard: 'Dashboard',
    document: 'Document',
    message: 'Message',
    layoutSize: 'Layout Size',
    selectTenant: 'Select Tenant',
    layoutSetting: 'Layout Setting',
    personalCenter: 'Personal Center',
    logout: 'Logout'
  }
};
