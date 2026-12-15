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
    sendCode: 'Send Code',
    registerNow: 'Register Now',
    forgotPassword: 'Forgot Password',
    agreementPrefix: 'By logging in, you agree to the',
    userAgreement: 'User Agreement',
    forgotPasswordTip: 'Please contact the administrator to reset your password',
    agreementTip: 'User agreement is not available yet',
    sendCodeSuccess: 'Verification code sent',
    phoneLoginTip: 'Phone login is under development',
    rememberPassword: 'Remember me',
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
  // Slide captcha
  slideVerify: {
    refresh: 'Refresh',
    tip: 'Drag the slider to complete the puzzle',
    success: 'Verified',
    loading: 'Loading...'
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
