// ==================== 数据资源登记审核类型定义（严格按照 数据资源登记审核.json 中的 schema） ====================

/** 审批流程进度节点 */
export interface WorkflowProgressNode {
  /** 节点名称 */
  nodeName: string;
  /** 节点编码 */
  nodeCode: string;
  /** 展示状态：done / back / processing / pending */
  status: string;
  /** 展示状态中文 */
  statusText: string;
  /** 完成/处理时间 */
  finishTime: string;
  /** 审批人用户ID */
  approver: string;
  /** 审批人展示文案（已办显示昵称，待办显示「等待角色：xxx审批」等） */
  approverText: string;
  /** 审批意见 */
  message: string;
  /** 是否业务自定义节点（如提交、完成） */
  customNode: boolean;
}

/** 审批流程进度结果 */
export interface WorkflowProgressResult {
  /** 实例ID */
  instanceId: number;
  /** 流程/业务整体状态 */
  flowStatus: string;
  /** 流程/业务整体状态中文 */
  flowText: string;
  /** 审批进度节点（门户步骤条展示） */
  nodes: WorkflowProgressNode[];
}

/** 数据资源 VO（严格匹配 基础支撑模块平台.openapi.json DataResourceBaseVo） */
export interface DataResourceBaseVo {
  /** 主键ID */
  resourceId: number;
  /** 唯一标识 */
  resourceNo: string;
  /** 行业分类code值 */
  industry: string;
  /** 行业分类名称 */
  industryName: string;
  /** 资源名称 */
  resourceName: string;
  /** 身份标识 */
  identityId: string;
  /** 资源持有方 */
  resourceOwner: string;
  /** 联系人 */
  contacter: string;
  /** 联系方式 */
  contactInformation: string;
  /** 资源摘要 */
  resourceAbstract: string;
  /** 资源格式（电子表格/数据库类/图形图像类/流媒体类/自描述格式） */
  resourceFormat: string;
  /** 信息项（JSON 字符串） */
  itemListStr: string;
  /** 数据来源 01:原始取得 02:收集取得 03:交易取得 04:其他 */
  dataSource: string;
  /** 是否涉及个人信息 0-不涉及，1-涉及 */
  personalInformation: number;
  /** 其他 */
  others: string;
  /** 登记类型 1:首次登记 2:变更登记 3:注销登记 4:续期登记（字典key:data_resource_register_type） */
  registerType: string;
  /** 操作说明 */
  operationDesc: string;
  /** 审批记录ID */
  recordId: number;
  /** 关联数据产品名称数组 */
  prodNames: string[];
  /** 登记审批状态 0-待审批，1-交易平台审批通过(支撑平台待审批)，2-审批通过，3-审批驳回，4-已撤回 */
  status: string;
  /** 审批状态名称（列表/详情展示字段） */
  approveStatusName?: string;
  /** 审批状态（0-待审批，1-审核通过，2-审核驳回，3-审核拒绝）字典key:register_approval_status */
  approveStatus: string;
  /** 当前审批节点（字典 current_approval_node_type，列表「资源状态」） */
  currentNodeName: string;
  /** 基础支撑平台审核状态（列表「审核状态」，字典 wf_business_status） */
  basicSupportApprovalStatus?: string;
  /** 审批节点进度（通用结构，含 workflow 历史节点） */
  progress: WorkflowProgressResult;
}

/** 列表查询参数（严格匹配 JSON /data-resource/list 入参） */
export interface DataResourceListQuery {
  /** 资源名称 */
  resourceName?: string;
  /** 资源持有方 */
  resourceOwner?: string;
  /** 行业分类（从 /industry-category/list 获取字典数据） */
  industry?: string;
  /** 登记类型 1:首次登记 2:变更登记 3:注销登记 4:续期登记（字典key:data_resource_register_type） */
  registerType?: string;
  /** 是否涉及个人信息 */
  personalInformation?: number;
  /** 数据来源 01:原始取得 02:收集取得 03:交易取得 04:其他（字典key:data_resource_data_source） */
  dataSource?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序的方向 desc 或者 asc */
  isAsc?: string;
  /** 提交时间最小值（格式yyyy-mm-dd） */
  sumbit_time_start?: string;
  /** 提交时间最大值（格式yyyy-mm-dd） */
  sumbit_time_end?: string;
  /** 审批编号（旧字段，历史遗留） */
  businessCode?: string;
  /** 审核单号（列表筛选字段，匹配列表返回的 approveNo） */
  approveNo?: string;
  /** 审核状态（原总流程状态字段，字典 wf_business_status） */
  basicSupportApprovalStatus?: string;
  /** 审批状态（0-待审批，1-审核通过，2-审核驳回，3-审核拒绝）字典key:register_approval_status */
  approveStatus?: string;
  /** 登记审批状态（空值-全部，0-待审批，1-审批通过，2-审批驳回，3-已撤回）—— 导出接口使用 */
  status?: string;
}

/** 列表响应 */
export interface DataResourceListResponse {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: DataResourceBaseVo[];
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 待审核状态总数 */
  statusPendingCount: string;
  /** 审核通过总数 */
  statusApprovedCount: string;
  /** 审核驳回总数 */
  statusRejectedCount: string;
  /** 已撤回总数 */
  statusWithdrawnCount: string;
}

/** 详情响应 */
export interface DataResourceDetailResponse {
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 数据对象 */
  data: DataResourceBaseVo;
}

/** 审批通过请求体（严格匹配 JSON /data-resource/approve） */
export interface DataResourceApproveBody {
  /** 资源主键ID */
  resourceId: string;
  /** 审批记录ID */
  recordId: string;
  /** 审批意见 */
  message: string;
}

/** 审批驳回请求体（严格匹配 JSON /data-resource/reject） */
export interface DataResourceRejectBody {
  /** 资源主键ID */
  resourceId: string;
  /** 审批记录ID */
  recordId: string;
  /** 驳回原因 */
  message: string;
}

/** 审批状态统计响应（严格匹配 JSON /data-resource/statistics） */
export interface DataResourceStatisticsResponse {
  code: number;
  msg: string;
  data: {
    /** 待审批状态数量总和 */
    statusPendingCount: number;
    /** 已通过状态数量总和 */
    statusApprovedCount: number;
    /** 已驳回状态数量总和 */
    statusRejectedCount: number;
    /** 已撤回状态数量总和 */
    statusWithdrawnCount: number;
  };
}

/** 数据资源登记批量办理参数（对应后端 DataResourceRegisterBatchAuditBo） */
export interface DataResourceRegisterBatchAuditBo {
  /** 审核记录ID列表 */
  recordIds: (number | string)[];
  /** 是否同意；true 为通过，false 为驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}
