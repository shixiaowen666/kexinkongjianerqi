/**
 * 标题：         types.ts
 * 功能：         连接器认证审核接口类型
 * 修改记录：
 * 修改人：        郭旭东
 *   - 2026-09-14：列表连接器状态补充 currentNodeName（字典 current_approval_node_type）
 *   - 2026-09-14：列表审核状态取 overallApprovalStatus（原总流程状态字段）
 *   - 2026-09-14：查询区审核状态筛选入参改为 overallApprovalStatus
 */

/** 连接器信息查询参数 */
export interface ConnectorInfoQuery extends PageQuery {
  /** 所属接入主体名称 */
  ownerIdentityName?: string;
  /** 连接器名称 */
  connectorName?: string;
  /** 供应商名称 */
  supplierName?: string;
  /** 审核状态（原总流程状态字段 overallApprovalStatus，字典 wf_business_status） */
  overallApprovalStatus?: string;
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
  /** 连接器状态（字典 current_approval_node_type） */
  currentNodeName?: string;
  /** 审核状态（原总流程状态字段，字典 wf_business_status） */
  overallApprovalStatus?: string;
  [property: string]: any;
}
