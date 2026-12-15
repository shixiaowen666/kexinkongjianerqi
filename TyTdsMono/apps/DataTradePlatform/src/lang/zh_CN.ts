/**
 * 标题：         zh_CN.ts
 * 功能：         中文语言包
 * 说明：         存量文件补充 Info；login.companySupply 为企业信息补充模式弹窗文案（认证向导页展示）
 * 当前版本：     1.1
 * 创建信息：     Created on 2026-06-29
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-03：companySupply 弹窗文案改为「温馨提示/新旧平台数据迁移完善缺失信息」
 */
export default {
  // 路由国际化
  route: {
    dashboard: '首页',
    document: '项目文档'
  },
  login: {
    selectPlaceholder: '请选择/输入公司名称',
    accountLogin: '账号登录',
    phoneLogin: '手机登录',
    username: '请输入您的账号',
    password: '请输入您的密码',
    phone: '请输入手机号',
    smsCode: '请输入验证码',
    login: '登录',
    logging: '登录中...',
    code: '请输入验证码',
    sendCode: '发送验证码',
    registerNow: '立即注册',
    forgotPassword: '忘记密码',
    agreementPrefix: '注册登录即表示同意',
    userAgreement: '用户服务协议',
    forgotPasswordTip: '请联系管理员重置密码',
    agreementTip: '用户协议暂未开放',
    sendCodeSuccess: '验证码已发送',
    phoneLoginTip: '手机登录功能开发中',
    rememberPassword: '记住我',
    rule: {
      tenantId: {
        required: '请输入您的租户编号'
      },
      username: {
        required: '请输入您的账号'
      },
      password: {
        required: '请输入您的密码'
      },
      code: {
        required: '请输入验证码'
      },
      phone: {
        required: '请输入手机号',
        pattern: '请输入正确的手机号'
      },
      smsCode: {
        required: '请输入验证码'
      }
    },
    social: {
      wechat: '微信登录',
      maxkey: 'MaxKey登录',
      topiam: 'TopIam登录',
      gitee: 'Gitee登录',
      github: 'Github登录'
    },
    // 企业基础信息待完善引导（新旧平台数据迁移提示，认证向导补充模式页弹窗展示）
    companySupply: {
      title: '温馨提示',
      content: '系统正在进行新旧平台数据迁移，检测到部分信息字段不全。请您完善缺失信息，完成迁移。',
      confirm: '确认'
    }
  },
  // 滑块验证码
  slideVerify: {
    refresh: '刷新',
    tip: '向右拖动滑块完成拼图',
    success: '验证成功',
    loading: '加载中...'
  },
  // 导航栏国际化
  navbar: {
    full: '全屏',
    language: '语言',
    dashboard: '首页',
    document: '项目文档',
    message: '消息',
    layoutSize: '布局大小',
    selectTenant: '选择租户',
    layoutSetting: '布局设置',
    personalCenter: '个人中心',
    logout: '退出登录'
  }
};
