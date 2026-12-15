/**
 * 标题：         en_US.ts
 * 功能：         英文语言包
 * 说明：         存量文件补充 Info；login.companySupply 为企业信息补充模式弹窗文案（认证向导页展示）
 * 当前版本：     1.1
 * 创建信息：     Created on 2026-06-29
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-03：companySupply 弹窗文案同步改为数据迁移提示（与 zh_CN 保持一致）
 */
export default {
  // 路由国际化
  route: {
    dashboard: 'Dashboard',
    document: 'Document'
  },
  // 登录页面国际化
  login: {
    accountLogin: 'Account Login',
    phoneLogin: 'Phone Login',
    phoneLoginTip: 'Phone login API integration is in progress',
    phone: 'Please enter your mobile number',
    smsCode: 'Please enter verification code',
    sendCode: 'Send Code',
    sendCodeSuccess: 'Verification code sent',
    registerNow: 'Register Now',
    forgotPassword: 'Forgot Password',
    forgotPasswordTip: 'Forgot password is not available yet',
    agreementPrefix: 'By logging in, you agree to the',
    userAgreement: 'User Agreement',
    agreementTip: 'User agreement is not available yet',
    selectPlaceholder: 'Please select/enter a company name',
    username: 'Username',
    password: 'Password',
    login: 'Login',
    logging: 'Logging...',
    code: 'Verification Code',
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
        required: 'Please enter your mobile number',
        pattern: 'Please enter a valid mobile number'
      },
      smsCode: {
        required: 'Please enter a verification code'
      }
    },
    social: {
      wechat: 'Wechat Login',
      maxkey: 'MaxKey Login',
      topiam: 'TopIam Login',
      gitee: 'Gitee Login',
      github: 'Github Login'
    },
    // Guide for incomplete company basic information (data migration notice, shown in supply-mode wizard page)
    companySupply: {
      title: 'Notice',
      content:
        'The system is migrating data from the old platform to the new one. Some information fields are incomplete. Please complete the missing information to finish the migration.',
      confirm: 'OK'
    }
  },
  // Slider captcha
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
