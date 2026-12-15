/**
 * 标题：         myIdentity/types.ts
 * 功能：         用户中心「我的身份」相关接口类型定义
 * 说明：         覆盖主体身份、认证申请、平台/连接器身份、开通入参、企业迁移历史附件等 VO/Payload
 * 当前版本：     1.0
 * 创建人：       姚磊
 * 创建信息：     Created on 2026-07-25
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-11-23：创建：补充历史类型注释梳理；新增企业迁移历史附件 VO CompanyMigrationAuthFileVO
 */
/**
 * 个人认证信息（subjectCategory=0）
 */
export interface PersonApplyVO {
  /** 申请主键 */
  applyId?: number | string;
  /** 真实姓名 */
  realName?: string;
  /** 证件类型（字典 trade_certtype） */
  certType?: string;
  /** 证件人像面 */
  certFrontUrl?: string;
  /** 证件国徽面 */
  certBackUrl?: string;
  /** 证件号码 */
  certNo?: string;
  /** 手机号 */
  phonenumber?: string;
  /** 证件有效期开始 */
  certValidStart?: string;
  /** 证件有效期结束 */
  certValidEnd?: string;
  /** 证件有效期是否长期：0 否 / 1 是 */
  certValidLongTerm?: string;
  /** 电子邮箱 */
  email?: string;
  /** 联系地址 */
  contactAddress?: string;
  /** 个人认证方式（字典 trade_auth_method） */
  authMethod?: string;
  /** 身份标识 */
  identityId?: string;
  /** 凭证文件 */
  certText?: string;
  [key: string]: any;
}

/**
 * 企业认证信息（subjectCategory=1）
 * Apifox: DtCompanyAuthApplyVo / companyApply
 */
export interface CompanyApplyVO {
  /** 申请主键 */
  applyId?: number | string;
  /** 法人或其他组织名称 */
  orgName?: string;
  /** 企业 Logo 文件地址 */
  logoFileUrl?: string;
  /** 统一社会信用代码 */
  creditCode?: string;
  /** 住所/注册地址 */
  registeredAddress?: string;
  /** 注册资本 */
  registeredCapital?: string;
  /** 成立日期 */
  establishDate?: string;
  /** 行业类型（字典 dt_industry_type） */
  industryType?: string;
  /** 行业类型小类 */
  industryTypeSmall?: string;
  /** 经营范围 */
  businessScope?: string;
  /** 法定代表人姓名 */
  legalRepName?: string;
  /** 法定代表人手机号 */
  legalRepPhone?: string;
  /** 法定代表人邮箱 */
  legalRepEmail?: string;
  /** 身份标识 */
  identityId?: string;
  /** 凭证文件 */
  certText?: string;
  /** 营业执照文件地址 */
  businessLicenseUrl?: string;
  /** 营业执照文件名（开通页证件扫描件展示用） */
  businessLicenseUrlFileName?: string;
  /** 营业执照文件地址（开通页证件扫描件展示用） */
  businessLicenseUrlFileUrl?: string;
  /** 法定代表人证件人像面 */
  legalRepCertFrontUrl?: string;
  /** 法定代表人证件人像面文件名（开通页证件扫描件展示用） */
  legalRepCertFrontUrlFileName?: string;
  /** 法定代表人证件人像面文件地址（开通页证件扫描件展示用） */
  legalRepCertFrontUrlFileUrl?: string;
  /** 法定代表人证件国徽面 */
  legalRepCertBackUrl?: string;
  /** 法定代表人证件国徽面文件名（开通页证件扫描件展示用） */
  legalRepCertBackUrlFileName?: string;
  /** 法定代表人证件国徽面文件地址（开通页证件扫描件展示用） */
  legalRepCertBackUrlFileUrl?: string;
  [key: string]: any;
}

/**
 * 交易平台身份开通审批进度节点（对齐 progress.nodes）
 */
export interface PlatformIdentityProgressNode {
  /** 节点名称 */
  nodeName?: string;
  /** 节点编码 */
  nodeCode?: string | null;
  /** 节点状态：done / back / processing / pending 等 */
  status?: string;
  /** 节点状态文案 */
  statusText?: string;
  /** 完成时间 */
  finishTime?: string | null;
  /** 审批意见 */
  message?: string | null;
  /** 审批人展示文案 */
  approverText?: string | null;
}

/**
 * 交易平台身份开通审批进度
 */
export interface PlatformIdentityProgressVO {
  /** 流程实例 ID */
  instanceId?: number | string;
  /** 流程状态 */
  flowStatus?: string;
  /** 流程状态文案（如：审核中） */
  flowText?: string;
  /** 审批节点列表 */
  nodes?: PlatformIdentityProgressNode[];
}

/**
 * 交易平台身份
 */
export interface PlatformIdentityVO {
  /** 身份名称 */
  identityName?: string;
  /** 身份类型 provider / consumer / service */
  identityType?: string;
  /** 是否已开通 1是 0否 */
  certified?: string;
  /**
   * 状态角标字段
   * 已开通（certified=1）：0 启用，1 禁用
   * 未开通：2 申请中
   */
  status?: string;
  /** 开通时间 */
  openTime?: string;
  /** 身份描述 */
  identityDesc?: string;
  /** 开通申请审批进度（申请中时有值） */
  progress?: PlatformIdentityProgressVO;
  [key: string]: any;
}

/** 平台身份开通-证明材料文案（提供方 / 使用方 / 服务商） */
export const PLATFORM_OPEN_PROOF_COPY = {
  provider: {
    tradeCommitment: '数据交易承诺函-提供方',
    securityCommitment: '数据安全承诺书-提供方'
  },
  consumer: {
    tradeCommitment: '数据交易承诺函-使用方',
    securityCommitment: '数据安全承诺书-使用方'
  },
  service: {
    serviceType: '服务商类型',
    capabilityProof: '数据服务能力证明文件',
    creditProof: '信用证明文件',
    otherFile: '其他文件'
  }
} as const;

/**
 * 开通使用方身份
 * POST /companyAuthApply/openConsumer
 */
export interface OpenConsumerPayload {
  /** 主表 apply_id（已完成主体认证） */
  applyId: number | string;
  /** 数据交易承诺函-使用方 */
  consumerTradeUrl: string;
  /** 数据安全承诺书-使用方 */
  consumerSecurityUrl: string;
  /** 使用方其它文件（可选） */
  consumerOtherUrl?: string;
}

/**
 * 开通提供方身份入参
 * POST /companyAuthApply/openProvider
 */
export interface OpenProviderPayload {
  /** 主表 apply_id（已完成主体认证） */
  applyId: number | string;
  /** 数据交易承诺函-提供方 */
  providerTradeUrl: string;
  /** 数据安全承诺书-提供方 */
  providerSecurityUrl: string;
  /** 提供方其它文件（可选） */
  providerOtherUrl?: string;
}

/**
 * 开通服务商身份入参
 * POST /companyAuthApply/openService
 */
export interface OpenServicePayload {
  /** 主表 apply_id（已完成主体认证） */
  applyId: number | string;
  /** 服务商类型（字典 dt_service_type；多选时逗号拼接） */
  dtServiceType: string;
  /** 数据服务能力证明文件 */
  serviceCapabilityUrl: string;
  /** 信用证明文件 */
  serviceCreditUrl: string;
  /** 其他文件（可选） */
  serviceOtherUrl?: string;
}

/** 判断交易平台身份类型（优先 identityType，其次名称） */
export const resolvePlatformIdentityType = (
  item?: Pick<PlatformIdentityVO, 'identityType' | 'identityName'> | null
): 'provider' | 'consumer' | 'service' | '' => {
  const type = String(item?.identityType || '').toLowerCase();
  if (type === 'provider' || type === 'consumer' || type === 'service') return type;
  const name = item?.identityName || '';
  if (name.includes('提供方')) return 'provider';
  if (name.includes('使用方') || name.includes('需方')) return 'consumer';
  if (name.includes('服务商') || name.includes('服务方')) return 'service';
  return '';
};

/**
 * 连接器身份
 */
export interface ConnectorIdentityVO {
  /** 连接器主键 */
  connectorId?: number | string;
  /** 连接器名称 */
  connectorName?: string;
  identityName?: string;
  /** 连接器身份标识 */
  identityId?: string;
  /** 连接器状态：2 已注销（已注销的连接器不展示编辑/注销入口） */
  status?: number | string;
  /** 是否已注册/开通 1是 0否 */
  certified?: string;
  /** 审核状态（字典 wf_business_status） */
  overallApprovalStatus?: string;
  /** 开通/注册时间 */
  applyTime?: string;
  openTime?: string;
  joinTime?: string;
  /** 连接器描述 */
  connectorDesc?: string;
  identityDesc?: string;
  description?: string;
  /** 是否存在进行中的连接器申请；true 时隐藏编辑/注销 */
  hasPendingApply?: boolean | number | string;
  [key: string]: any;
}

/**
 * 连接器注册审批进度
 * GET /data-trade/connConnector/{connectorId}/progress
 */
export interface ConnectorRegisterProgressVO {
  /** 连接器主键 */
  connectorId?: number | string;
  /** 连接器名称 */
  connectorName?: string;
  /** 申请类型：1 更新（展示详情按钮） */
  applyType?: number | string;
  /** 申请单 ID（详情接口用） */
  applyId?: number | string;
  /** 审核状态（字典 wf_business_status） */
  overallApprovalStatus?: string;
  /** 状态标题 */
  statusTitle?: string;
  /** 状态副标题 */
  statusSubtitle?: string;
  /** 当前节点名称 */
  currentNodeName?: string;
  /** 审批进度详情 */
  progress?: {
    /** 流程实例 ID */
    instanceId?: number;
    /** 流程状态 */
    flowStatus?: string;
    /** 流程状态文案 */
    flowText?: string;
    /** 审批节点列表 */
    nodes?: Array<{
      /** 节点名称 */
      nodeName?: string;
      /** 节点编码 */
      nodeCode?: string;
      /** 节点状态：done / back / processing / pending */
      status?: string;
      /** 节点状态文案 */
      statusText?: string;
      /** 完成时间 */
      finishTime?: string | null;
      /** 审批人 */
      approver?: string | null;
      /** 审批人展示文案 */
      approverText?: string | null;
      /** 审批意见 */
      message?: string | null;
      /** 是否自定义节点 */
      customNode?: boolean;
    }>;
  };
  /** 是否可撤销 */
  canCancel?: boolean;
  /** 是否可重新认证 */
  canResubmit?: boolean;
  /** 连接器详情（重新认证回填） */
  connector?: ConnectorProgressDetailVO;
}

/**
 * 进度接口 connector 详情
 * GET /connConnector/{connectorId}/progress → connector
 */
export interface ConnectorProgressDetailVO {
  /** 连接器主键ID */
  connectorId?: number | string;
  /** 连接器名称 */
  connectorName?: string;
  /** 网络接入类型（字典 network_access_type） */
  connectorJoinType?: number | string;
  /** 接入主体名称 */
  ownerIdentityName?: string;
  /** 所属接入主体身份标识 */
  ownerIdentityId?: string;
  /** 接入主体类型（0个人 1公司） */
  subjectType?: string;
  /** 连接器类型（字典 connector_type） */
  connectorType?: number | string;
  /** 物理设备唯一标识（MAC） */
  connectorMac?: string;
  /** 接入连接器地址 */
  accessAddr?: string;
  /** 产品SN号 */
  connectorSN?: string;
  /** 连接器版本 */
  connectorVersion?: string;
  /** 物理设备标识 */
  physicalDeviceId?: string;
  /** 供应商名称 */
  supplierName?: string;
  /** 供应商统一社会信用代码/证件号码 */
  supplierCode?: string;
  /** 连接器凭证文件 OSS 主键（CSR） */
  csrOssId?: string;
  /** 凭证预览地址（回显用） */
  csrFileUrl?: string;
  /** 凭证文件名（回显用） */
  csrFileName?: string;
  /** @deprecated 进度驳回回填兼容，优先用 csrFileUrl */
  certFileDownloadUrl?: string;
  /** @deprecated 进度驳回回填兼容，优先用 csrFileName */
  certFileName?: string;
  /** SAAS：租户 companyId */
  companyId?: number | string;
  /** SAAS：登录地址 */
  loginUrl?: string;
}

const CONNECTOR_RESUBMIT_DRAFT_KEY = 'connector_register_resubmit_draft';

/** 缓存重新认证回填数据（进度页 → 注册页） */
export const saveConnectorResubmitDraft = (connector: ConnectorProgressDetailVO) => {
  sessionStorage.setItem(CONNECTOR_RESUBMIT_DRAFT_KEY, JSON.stringify(connector));
};

/** 读取并清除重新认证回填数据 */
export const takeConnectorResubmitDraft = (): ConnectorProgressDetailVO | null => {
  const raw = sessionStorage.getItem(CONNECTOR_RESUBMIT_DRAFT_KEY);
  sessionStorage.removeItem(CONNECTOR_RESUBMIT_DRAFT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ConnectorProgressDetailVO;
  } catch {
    return null;
  }
};

/** 连接器审批进度页文案 */
export const CONNECTOR_PROGRESS_COPY = {
  /** 返回 */
  back: '返回',
  /** 缺少连接器标识 */
  missingId: '缺少连接器标识',
  /** 连接器注册申请已驳回 */
  rejected: '连接器注册申请已驳回',
  /** 请等待审核 */
  waiting: '请等待审核'
} as const;

/**
 * 当前登录用户主体身份信息
 */
export interface CurrentUserIdentityVO {
  /** 主体类型（0个人 1企业） */
  subjectCategory?: string;
  /** 个人认证信息（subjectCategory=0 时有值） */
  personApply?: PersonApplyVO | null;
  /** 企业认证信息（subjectCategory=1 时有值） */
  companyApply?: CompanyApplyVO | null;
  /** 交易平台身份列表 */
  platformIdentities?: PlatformIdentityVO[];
  /** 连接器身份列表 */
  connectors?: ConnectorIdentityVO[];
}

/**
 * 变更个人身份基础信息入参
 * POST /personAuthApply/updateBasicInfo
 */
export interface PersonBasicInfoUpdatePayload {
  /** 主表 apply_id（已完成主体认证） */
  applyId: number | string;
  /** 证件类型（字典 trade_certtype） */
  certType: string;
  /** 证件人像面文件访问地址 */
  certFrontUrl: string;
  /** 证件国徽面文件访问地址 */
  certBackUrl: string;
  /** 真实姓名 */
  realName: string;
  /** 证件号码 */
  certNo: string;
  /** 手机号 */
  phonenumber?: string;
  /** 证件有效期开始日期 */
  certValidStart?: string;
  /** 证件有效期结束日期 */
  certValidEnd?: string;
  /** 证件有效期是否长期：0 否 / 1 是 */
  certValidLongTerm?: string;
  /** 联系地址 */
  contactAddress?: string;
  /** 电子邮箱 */
  email?: string;
  /** 个人认证方式（字典 trade_auth_method） */
  authMethod: string;
}

/**
 * 变更企业法人/组织基础信息入参
 * POST /companyAuthApply/updateBasicInfo
 */
export interface CompanyBasicInfoUpdatePayload {
  /** 主表 apply_id（已完成主体认证） */
  applyId: number | string;
  /** 电子营业执照（非必填） */
  businessLicenseUrl?: string;
  /** 法人名称 */
  orgName: string;
  /** 统一社会信用代码 */
  creditCode: string;
  /** 法人类型（字典 dt_org_type） */
  orgType: string;
  /** 经营期限起始 */
  businessTermStart: string;
  /** 经营期限截止；长期有效时可为空 */
  businessTermEnd?: string;
  /** 营业期限是否长期有效：0 否 / 1 是 */
  businessTermLongTerm?: string;
  /** 经营范围 */
  businessScope?: string;
  /** 法人注册地址 */
  registeredAddress?: string;
  /** 注册金额 */
  registeredCapital?: string;
  /** 注册日期 */
  establishDate?: string;
  /** 行业类型 */
  industryType?: string;
  /** 行业小类 */
  industryTypeSmall?: string;
  /** 企业介绍 */
  companyText?: string;
  /** 法定代表人证件人像面（非必填） */
  legalRepCertFrontUrl?: string;
  /** 法定代表人证件国徽面（非必填） */
  legalRepCertBackUrl?: string;
  /** 法定代表人姓名 */
  legalRepName: string;
  /** 法定代表人证件号 */
  legalRepCertNo: string;
  /** 法定代表人手机号 */
  legalRepPhone?: string;
  /** 法定代表人邮箱 */
  legalRepEmail?: string;
  /** 法定代表人实名认证方式（字典 dt_company_auth_method） */
  legalRepAuthMethod: string;
  /** 法定代表人实名等级（字典 dt_auth_level） */
  legalRepAuthLevel?: string;
  /** 社保卡卡号 */
  socialCard?: string;
  /** 社保卡地址 */
  socialCardAddress?: string;
}

/**
 * 企业迁移历史认证附件
 * GET /companyMigration/authFiles/{identityId} 返回元素
 * 仅用于企业认证补充模式（needSupply=true）页面下方展示与预览，无需上传
 */
export interface CompanyMigrationAuthFileVO {
  /** 文件类型（code → 文案：business_license-营业执照 / promise-承诺书） */
  fileType?: string;
  /** OSS 文件主键 */
  ossId?: string | number;
  /** 文件预览地址 */
  url?: string;
  /** 原始文件名 */
  originalName?: string;
  /** 旧文件名（originalName 缺失时兜底展示） */
  oldFileName?: string;
}

/**
 * 企业基础信息待补充校验返回值
 * GET /companyAuthApply/needSupply
 */
export interface CompanyAuthNeedSupplyVO {
  /** true-需要补充（登录后强制跳转企业认证向导补充）；false-无需补充 */
  needSupply: boolean;
  /** 待补充申请主表 apply_id（needSupply 为 true 时有值） */
  applyId?: number | string;
}

/**
 * 注册连接器入参
 * POST /data-trade/connConnector/submitAndFlowStart
 */
export interface ConnectorRegisterPayload {
  /** 连接器主键（编辑 submitUpdate 必传） */
  connectorId?: number | string;
  /** 连接器名称 */
  connectorName: string;
  /** 网络接入类型（字典 network_access_type） */
  connectorJoinType: number | string;
  /** 所属接入主体名称 */
  ownerIdentityName: string;
  /** 所属接入主体身份标识 */
  ownerIdentityId: string;
  /** 连接器类型（字典 connector_type） */
  connectorType: number | string;
  /** 物理设备唯一标识（MAC） */
  connectorMac: string;
  /** 接入连接器地址 */
  accessAddr: string;
  /** 产品SN号（非必填） */
  connectorSN?: string;
  /** 连接器版本 */
  connectorVersion: string;
  /** 物理设备标识 */
  physicalDeviceId: string;
  /** 供应商名称 */
  supplierName: string;
  /** 供应商统一社会信用代码 */
  supplierCode: string;
  /** 连接器凭证文件 OSS 主键（CSR） */
  csrOssId?: string;
  /** 是否自动开启流程 */
  ifAutoStartFlow?: boolean;
  /** SAAS：租户 companyId（generateTenant 回填） */
  companyId?: number | string;
  /** SAAS：登录地址（generateTenant 回填） */
  loginUrl?: string;
}

/** SAAS 生成租户回填（我的身份-注册连接器） */
export interface SaasGenerateTenantVO {
  companyId?: number;
  /** 凭证 ossId（提交用） */
  csrOssId?: string;
  /** 凭证预览地址（回显用） */
  csrFileUrl?: string;
  /** 凭证文件名（回显用） */
  csrFileName?: string;
  loginUrl?: string;
  /** 接入连接器地址 */
  accessAddr?: string;
  /** 设备 MAC 地址 */
  connectorMac?: string;
}

/**
 * 修改当前登录用户密码入参
 * PUT /user/updatePwd
 */
export interface UpdatePasswordPayload {
  /** 原密码 */
  oldPassword: string;
  /** 新密码（至少8位，含大小写字母、数字与符号） */
  newPassword: string;
  /** 确认新密码 */
  confirmPassword: string;
}
