/**
 * 注册
 */
export type RegisterForm = {
  tenantId: string;
  username: string;
  password: string;
  confirmPassword?: string;
  code?: string;
  uuid?: string;
  userType?: string;
  nickname?: string;
  phone?: string;
  email?: string;
  smsCode?: string;
};

/**
 * 登录请求
 */
export interface LoginData {
  tenantId?: string;
  username?: string;
  password?: string;
  rememberMe?: boolean;
  socialCode?: string;
  socialState?: string;
  source?: string;
  code?: string;
  uuid?: string;
  clientId: string;
  grantType: string;
}

/**
 * 登录响应
 */
export interface LoginResult {
  access_token: string;
  /** 是否经办人；true 时登录页弹出身份选择，不继续 getInfo / 路由 */
  isAgent?: boolean | number | string;
  /** 经办人可选企业列表 */
  loginUserAgentList?: LoginUserAgentItem[];
}

/** 登录接口 loginUserAgentList 单项 */
export interface LoginUserAgentItem {
  agentId?: number | string;
  companyIdentityId?: string;
  companyName?: string;
  companyUserId?: string;
  dataScope?: string;
  personName?: string;
  personPhone?: string;
  remark?: string | null;
}

/**
 * 验证码返回
 */
export interface VerifyCodeResult {
  captchaEnabled: boolean;
  uuid?: string;
  img?: string;
}

/**
 * 租户
 */
export interface TenantVO {
  companyName: string;
  domain: any;
  tenantId: string;
}

export interface TenantInfo {
  tenantEnabled: boolean;
  voList: TenantVO[];
}
