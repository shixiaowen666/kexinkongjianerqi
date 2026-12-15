/**
 * 标题：      types.ts
 * 功能：      登录相关类型定义
 * 说明：      与 api/login 同目录约定；含经办人 loginUserAgentList
 * 当前版本：   1.1
 * 修改记录：
 *   - 2026-09-11：补充 isAgent / LoginUserAgentItem，供经办人登录分流
 */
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
  phonenumber?: string;
  smsCode?: string;
  clientId: string;
  grantType: string;
}

/**
 * 登录响应
 */
export interface LoginResult {
  access_token: string;
  /** 是否经办人；true 时弹出身份选择 */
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
