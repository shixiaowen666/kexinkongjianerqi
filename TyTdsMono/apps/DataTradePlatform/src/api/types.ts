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
  /** 短信登录手机号 */
  phonenumber?: string;
  /** 短信验证码 */
  smsCode?: string;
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
  identityId?: string;
  menuPerms?: string;
  personName?: string;
  personPhone?: string;
  remark?: string | null;
}

/** @deprecated 兼容旧字段，请优先用 LoginUserAgentItem */
export type AgentCompanyOption = LoginUserAgentItem;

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
