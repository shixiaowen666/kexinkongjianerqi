/** 连接器信息查询参数 */
export interface ConnectorInfoQuery extends PageQuery {
  /** 审核单号 */
  applyCode?: string;
  /** 所属接入主体名称 */
  ownerIdentityName?: string;
  /** 连接器名称 */
  connectorName?: string;
  /** 供应商名称 */
  supplierName?: string;
  /** 审核状态（字典编码：wf_business_status） */
  approvalStatus?: string;
  /** 申请类型（0注册 1编辑 2注销） */
  applyType?: string;
  /** 连接器身份标识 */
  identityId?: string;
  /** 连接器状态（0禁用 1启用） */
  status?: string;
  /** 运行状态（1在线 2离线 3异常） */
  runningStatus?: number | '';
  /** 接入时间范围查询 */
  joinTimeQuery?: string;
  /** 申请时间范围查询 */
  applyTimeQuery?: string;
}

/** 连接器信息列表/详情返回对象 */
export interface ConnectorInfoVO {
  connectorId?: number;
  connectorName?: string;
  ownerIdentityName?: string;
  identityId?: string;
  status?: string;
  connectorType?: number;
  joinTime?: string;
  runningStatus?: number;
  supplierName?: string;
  [property: string]: any;
}

/** SAAS 生成租户回填 */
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
