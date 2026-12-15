import request from '@/utils/request';
import { AxiosPromise } from 'axios';

const BASE_URL = '/data-trade/dataPropertyInstance';

/** 审批管理分页查询 - 请求参数 */
export interface DataPropertyApproveListQuery {
  /** 数据名称 */
  dataName?: string;
  /** 申请编号 */
  propertyNo?: string;
  /** 审批提交时间起 */
  instanceStartTime?: string;
  /** 审批提交时间止 */
  instanceEndTime?: string;
  /** 登记类型：0首次 1转让 2变更 3续期 4注销 */
  registrationType?: string;
  /** 审批状态：0待审批 1审批通过 2审批驳回 3已撤回 */
  instanceStatus?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 审批列表行（后端 DataPropertyApprovePageVo） */
export interface DataPropertyApprovePageVo {
  /** 当前登录人是否可审批 */
  canAudit?: boolean;
  /** 当前登录人是否可重新提交 */
  canSubmit?: boolean;
  /** 当前用户待办任务 ID，canAudit/canSubmit 为 true 时有值 */
  currentTaskId?: number | string;
  dataName?: string;
  propertyNo?: string;
  /** 登记类型编码：0首次 1转让 2变更 3续期 4注销 */
  registrationType?: string;
  /** 登记类型中文 */
  registrationTypeText?: string;
  /** 审批状态编码：0待审批 1审批通过 2审批驳回 3已撤回 */
  instanceStatus?: string;
  /** 审批状态中文 */
  instanceStatusText?: string;
  /** 审批提交时间 */
  instanceTime?: string;
  /** 数据资产主键 ID */
  propertyId?: number | string;
  /** 审批工作流实例 ID */
  instanceId?: number | string;
}

/** 审批分页列表响应 */
export interface DataPropertyApproveListResult {
  total?: number;
  rows?: DataPropertyApprovePageVo[];
  code?: number;
  msg?: string;
}

/**
 * 审批管理分页查询
 */
export const listDataPropertyApproval = (data: DataPropertyApproveListQuery): AxiosPromise<DataPropertyApproveListResult> => {
  return request({
    url: `${BASE_URL}/approveList`,
    method: 'post',
    data
  });
};

/** 按审批状态分组统计 - 请求参数（不含分页与状态筛选） */
export type DataPropertyApproveStatusCountQuery = Omit<DataPropertyApproveListQuery, 'pageNum' | 'pageSize' | 'instanceStatus'>;

/** 按审批状态分组统计 - 响应项 */
export interface DataPropertyApproveStatusCountVo {
  /** 审批状态：0待审批 1审批通过 2审批驳回 3已撤回 */
  instanceStatus?: string;
  /** 该状态下审批总数 */
  total?: number;
}

export interface DataPropertyApproveStatusCountResult {
  code?: number;
  msg?: string;
  data?: DataPropertyApproveStatusCountVo[];
}

/**
 * 按审批状态分组统计总数
 * POST /data-trade/dataPropertyInstance/statusCount
 */
export const countDataPropertyApprovalByStatus = (
  data: DataPropertyApproveStatusCountQuery
): AxiosPromise<DataPropertyApproveStatusCountResult> => {
  return request({
    url: `${BASE_URL}/statusCount`,
    method: 'post',
    data
  });
};

/** 审批通过 - 请求参数 */
export interface DataPropertyApprovePayload {
  /** 待办任务 ID（列表 currentTaskId） */
  taskId: number | string;
  /** 办理意见（可选） */
  message?: string;
  /** 流程变量：首次登记可传 needPublicity / publicityDays */
  variables?: {
    needPublicity?: boolean;
    publicityDays?: number;
  };
}

/** 审批驳回 - 请求参数 */
export interface DataPropertyRejectPayload {
  /** 待办任务 ID（列表 currentTaskId） */
  taskId: number | string;
  /** 驳回原因 */
  message: string;
}

/**
 * 审批通过（完成待办任务）
 */
export const approveDataProperty = (data: DataPropertyApprovePayload) => {
  return request({
    url: '/workflow/task/completeTask',
    method: 'post',
    data
  });
};

/**
 * 审批驳回（驳回到申请人）
 */
export const rejectDataProperty = (data: DataPropertyRejectPayload) => {
  return request({
    url: '/workflow/task/backProcess',
    method: 'post',
    data
  });
};

/** 撤销流程申请 - 请求参数 */
export interface CancelProcessApplyPayload {
  /** 业务 ID（数据资产 propertyId） */
  businessId: string | number;
  /** 办理意见 */
  message?: string;
}

/**
 * 撤销流程申请（撤回）
 * PUT /workflow/instance/cancelProcessApply
 */
export const cancelProcessApply = (data: CancelProcessApplyPayload) => {
  return request({
    url: '/workflow/instance/cancelProcessApply',
    method: 'put',
    data
  });
};
