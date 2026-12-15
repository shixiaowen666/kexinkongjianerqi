/**
 * 标题：      approval/types.ts
 * 功能：      数据资源审批（支撑平台）相关类型
 * 说明：      对接「数据资源管理-支撑平台 / 数据资源审批」
 *            字典：data_resource_register_type / data_resource_data_source / wf_business_status
 *            Tab/列表筛选入参字段：approveStatus
 *            所有 ID 字段使用 string，避免大整型精度丢失
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-13
 * 修改内容：      审批状态字典 DICT_TYPE_APPROVE_STATUS 改为 wf_business_status
 * 修改时间：      2026-09-16
 * 修改内容：      字典/是否/状态类格式化空值由“-”改为“无”
 * 修改人：        沈鑫
 * 修改时间：      2026-10-27
 * 修改内容：      新增批量审批入参 DataResourceRegisterBatchAuditBo（POST /basic-support/data-resource/register/batch-audit，仅记录ID + 结果 + 意见，无公示字段）
 * 修改人：        沈鑫
 * 修改时间：      2026-10-29
 * 修改内容：      批量审批入参补充公示字段 allowPublicity / publicityDays（仅审核通过时传）
 */
import { selectDictLabel } from '@/utils/ruoyi';

/** 字典 type：data_resource_register_type */
export const DICT_TYPE_REGISTER_TYPE = 'data_resource_register_type';
/** 字典 type：data_resource_data_source */
export const DICT_TYPE_DATA_SOURCE = 'data_resource_data_source';
/** 字典 type：wf_business_status（approveStatus 展示/筛选用） */
export const DICT_TYPE_APPROVE_STATUS = 'wf_business_status';
/** 字典 type：register_source */
export const DICT_TYPE_REGISTER_SOURCE = 'register_source';
/** 是否涉及个人信息：0 否 1 是 */
export const PERSONAL_INFORMATION_OPTIONS = [
  { label: '是', value: 1 },
  { label: '否', value: 0 }
];

/** 审批进度节点 WorkflowProgressNode */
export interface WorkflowProgressNode {
  nodeName?: string;
  nodeCode?: string;
  /** done / processing / pending */
  status?: string;
  statusText?: string;
  finishTime?: string;
  approver?: string;
  approverText?: string;
  message?: string;
  customNode?: boolean;
}

/** 审批进度 WorkflowProgressResult */
export interface WorkflowProgressResult {
  instanceId?: string;
  flowStatus?: string;
  flowText?: string;
  nodes?: WorkflowProgressNode[];
}

/** 信息项 */
export interface ResourceItemVO {
  name?: string;
  type?: string;
  /** 字段长度 */
  length?: string | number;
}

/** 数据资源视图对象 DataResourceBaseVo */
export interface ResourceApprovalVO {
  /** 审批记录 ID */
  recordId?: string;
  resourceId?: string;
  /** 当前用户是否可审核 */
  canAudit?: boolean;
  resourceNo?: string;
  industry?: string;
  industryName?: string;
  resourceName?: string;
  identityId?: string;
  resourceOwner?: string;
  contacter?: string;
  contactInformation?: string;
  resourceAbstract?: string;
  resourceFormat?: string;
  /** 信息项 JSON 字符串 */
  itemListStr?: string;
  /** 数据来源，字典 data_resource_data_source */
  dataSource?: string;
  personalInformation?: number | string;
  others?: string;
  /** 登记类型，字典 data_resource_register_type */
  registerType?: string;
  operationDesc?: string;
  /**
   * 登记审批状态（列表筛选 status）
   * 0待审批 / 1审批通过 / 2审批驳回 / 3已撤回
   */
  status?: string;
  /** 审批状态，字典 wf_business_status */
  approveStatus?: string;
  /** 审核单号 */
  approveNo?: string;
  /** 登记来源，字典 register_source */
  registerSource?: string;
  /** 当前审核节点名称 */
  currentNodeName?: string;
  progress?: WorkflowProgressResult;
  /** 详情可能带回的当前待办任务 ID */
  currentTaskId?: string;
  taskId?: string;
  submitTime?: string;
  /** 创建/提交时间（详情展示优先） */
  createTime?: string;
  approveRemark?: string;
}

/** TableDataInfoDataResourceBaseVo */
export interface ResourceApprovalListResult {
  total: number;
  rows: ResourceApprovalVO[];
  code?: number;
  msg?: string;
}

/** RDataResourceBaseVo */
export interface ResourceApprovalDetailResult {
  code?: number;
  msg?: string;
  data: ResourceApprovalVO;
}

/** 列表查询参数（对齐 POST /data-resource/list） */
export interface ResourceApprovalQuery {
  /** 审核单号 */
  approveNo?: string;
  resourceName?: string;
  resourceNo?: string;
  resourceOwner?: string;
  industry?: string;
  registerType?: string;
  personalInformation?: number | string;
  dataSource?: string;
  pageSize?: number;
  pageNum?: number;
  orderByColumn?: string;
  isAsc?: string;
  /** 接口字段拼写为 sumbitTime*（后端历史拼写） */
  sumbitTimeStart?: string;
  sumbitTimeEnd?: string;
  /** 列表状态：空全部 / 0待审批 / 1审批通过 / 2审批驳回 / 3已撤回 */
  status?: string;
  businessCode?: string;
  /** 字典 key: wf_business_status */
  approveStatus?: string;
}

/** 审批状态统计 */
export interface ResourceApprovalStatistics {
  statusPendingCount?: number;
  statusApprovedCount?: number;
  statusRejectedCount?: number;
  statusWithdrawnCount?: number;
}

export interface ResourceApprovalStatisticsResult {
  code?: number;
  msg?: string;
  data: ResourceApprovalStatistics;
}

export const createEmptyResourceApprovalStatistics = (): ResourceApprovalStatistics => ({
  statusPendingCount: 0,
  statusApprovedCount: 0,
  statusRejectedCount: 0,
  statusWithdrawnCount: 0
});

/** approveStatus 字典值 -> 统计接口字段 */
export const APPROVE_STATUS_COUNT_MAP: Record<string, keyof ResourceApprovalStatistics> = {
  '0': 'statusPendingCount',
  '1': 'statusApprovedCount',
  '2': 'statusRejectedCount',
  '3': 'statusWithdrawnCount'
};

/** 页面查询表单绑定（含仅前端使用的字段） */
export interface ResourceApprovalFormQuery {
  approveNo?: string;
  resourceName?: string;
  resourceNo?: string;
  resourceOwner?: string;
  personalInformation?: number | string | '';
  industryPath?: string[] | null;
  registerType?: string;
  dataSource?: string;
  /** 审核状态（字典 wf_business_status） */
  approveStatus?: string;
  submitTime?: string[] | null;
  pageNum?: number;
  pageSize?: number;
}

/** 审批通过入参 POST /data-resource/approve */
export interface ResourceApprovalApproveBo {
  /** 审批记录 ID */
  recordId: string;
  /** 是否允许公示：1-允许，0-不允许 */
  allowPublicity: string | number;
  /** 公示天数（仅允许公示时传） */
  publicityDays?: string | number;
  /** 审批意见（非必填） */
  message?: string;
}

/**
 * 数据资源登记批量审批入参
 * POST /basic-support/data-resource/register/batch-audit
 */
export interface DataResourceRegisterBatchAuditBo {
  /** 待审批记录 ID（大整数，用字符串传递避免精度丢失） */
  recordIds: (string | number)[];
  /** 是否同意：true 通过 / false 驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
  /** 是否允许公示：1-允许，0-不允许（仅审核通过时传，与单条审批 /data-resource/approve 保持一致） */
  allowPublicity?: string | number;
  /** 公示天数（仅允许公示时传） */
  publicityDays?: string | number;
}

/** 审批驳回入参 POST /data-resource/reject */
export interface ResourceApprovalRejectBo {
  /** 审批记录 ID */
  recordId: string;
  /** 驳回原因 */
  message: string;
}

/** 审批通过/驳回响应 */
export interface ResourceApprovalActionResult {
  code?: number;
  msg?: string;
  data?: {
    processId?: string;
  };
}

export const formatRegisterTypeLabel = (dictOptions: any, value: unknown) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dictOptions, String(value)) || String(value);
};

export const formatDataSourceLabel = (dictOptions: any, value: unknown) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dictOptions, String(value)) || String(value);
};

export const formatPersonalInformationLabel = (value: unknown) => {
  if (value === 1 || value === '1') return '是';
  if (value === 0 || value === '0') return '否';
  return '无';
};

/** 审批状态文案：优先 approveStatus + wf_business_status，其次 progress.flowText */
export const getApprovalStatusLabel = (row: ResourceApprovalVO, approveStatusDict?: any) => {
  const approveStatus = row.approveStatus != null && row.approveStatus !== '' ? String(row.approveStatus) : '';
  if (approveStatus) {
    const dictLabel = selectDictLabel(approveStatusDict, approveStatus);
    // selectDictLabel 未命中时会原样返回 value，不能当已翻译文案
    if (dictLabel && dictLabel !== approveStatus) {
      return dictLabel;
    }
    return '无';
  }
  if (row.progress?.flowText) return row.progress.flowText;
  const key = String(row.status ?? '');
  if (!key) return '无';
  const statusLabel = selectDictLabel(approveStatusDict, key);
  if (statusLabel && statusLabel !== key) {
    return statusLabel;
  }
  return '无';
};

/** 列表状态样式类型（优先 approveStatus） */
export const getApprovalStatusType = (row: ResourceApprovalVO) => {
  const flowStatus = row.progress?.flowStatus;
  if (flowStatus === 'waiting' || flowStatus === 'processing') return 'pending';
  if (flowStatus === 'finish') return 'approved';
  if (flowStatus === 'back') return 'rejected';
  if (flowStatus === 'cancel' || flowStatus === 'invalid' || flowStatus === 'termination') return 'withdrawn';

  const approveStatus = String(row.approveStatus ?? '');
  if (approveStatus === '0') return 'pending';
  if (approveStatus === '1') return 'approved';
  if (approveStatus === '2' || approveStatus === '3') return 'rejected';

  const status = String(row.status ?? '');
  if (status === '0') return 'pending';
  if (status === '1') return 'approved';
  if (status === '2') return 'rejected';
  if (status === '3') return 'withdrawn';
  return 'pending';
};

/** 是否可审批：approveStatus=0（审批中）/ status=0，或流程 waiting */
export const isApprovalPending = (row: ResourceApprovalVO) => {
  const approveStatus = String(row.approveStatus ?? '');
  const status = String(row.status ?? '');
  return approveStatus === '0' || status === '0' || row.progress?.flowStatus === 'waiting';
};

/** 是否首次登记（字典文案优先） */
export const isFirstRegisterType = (registerType: unknown, registerTypeDict?: any) => {
  const value = registerType == null || registerType === '' ? '' : String(registerType);
  if (!value) return false;
  const label = selectDictLabel(registerTypeDict, value);
  if (label) return label.includes('首次');
  return value === '0' || value === '1';
};

/** 解析信息项 JSON */
export const parseResourceItemList = (itemListStr?: string): ResourceItemVO[] => {
  if (!itemListStr) return [];
  try {
    const parsed = JSON.parse(itemListStr);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => ({
        name: item?.name ?? item?.fieldName ?? '',
        type: item?.type ?? item?.fieldType ?? '',
        length: item?.length ?? item?.fieldLength ?? item?.len ?? ''
      }));
    }
  } catch {
    // ignore
  }
  return [];
};

/** 字典文案：未命中时展示「无」（不回落裸码 / 本地硬编码） */
export const formatApprovalStatusByDict = (dictOptions: any, status?: string | null) => {
  if (status == null || status === '') return '无';
  const key = String(status);
  const dictLabel = selectDictLabel(dictOptions, key);
  if (dictLabel && dictLabel !== key) {
    return dictLabel;
  }
  return '无';
};
