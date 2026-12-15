/**
 * 标题：      businessNode/auth/index.ts
 * 功能：      业务节点认证管理 - API接口
 * 说明：      路径对齐 /basic-support/node/**；列表返回待审批业务节点，行内 canAudit 控制审核入口
 * 当前版本：  1.1
 * 创建信息：  Created by 曹奇虎 2026-07-07
 * 修改记录：
 * 修改人：    沈鑫
 *   -  2026-10-27：新增批量审批接口 batchAuditBusinessNodeAuth（POST /basic-support/node/batch-audit）；补充文件头信息块；入参字段按 Apifox 更新为 recordId/approveId（必填）+ serviceNodeType/nodeId（通过时必填）；确认 recordId 取列表行 serviceNodeRecordId
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 业务节点批量审批办理项（ServiceNodeBatchAuditBo.Item）
 * 必填：recordId、approveId；通过时另需 nodeId、serviceNodeType
 * 字段映射（Apifox + 后端确认）：recordId ← 列表行 serviceNodeRecordId；approveId ← 列表行 approveId；
 * serviceNodeType ← 列表行 serviceNodeType；nodeId ← 列表行 nodeId
 */
export interface ServiceNodeBatchAuditItem {
  /** 业务节点记录 ID，取列表行 serviceNodeRecordId，必填 */
  recordId: string | number;
  /** 审核单 ID，必填（大整数用字符串传递避免精度丢失） */
  approveId: string;
  /** 业务节点申请类型，通过时必填 */
  serviceNodeType?: string;
  /** 业务节点主键，通过时必填 */
  nodeId?: string | number;
}

/**
 * 业务节点批量审批入参
 * POST /basic-support/node/batch-audit
 */
export interface ServiceNodeBatchAuditBo {
  /** 待办理记录 */
  items: ServiceNodeBatchAuditItem[];
  /** 是否同意：true 通过 / false 驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}

/**
 * 查询业务节点认证列表
 * @param query 查询条件
 */
export const listBusinessNodeAuth = (query?: Record<string, any>): AxiosPromise<any> => {
  return request({
    url: '/basic-support/node/list/pending',
    method: 'get',
    params: query
  });
};

/**
 * 查询业务节点认证详情
 * @param recordId 业务节点主键
 */
export const getBusinessNodeAuth = (recordId: number | string): AxiosPromise<any> => {
  return request({
    url: `/basic-support/node/serviceNodeAuthDetails`,
    method: 'get',
    params: {
      recordId
    }
  });
};

/**
 * 业务节点认证审核通过
 * @param data 审核数据
 */
export const approveBusinessNodeAuth = (data: Record<string, any>) => {
  return request({
    url: '/basic-support/node/approve',
    method: 'post',
    data
  });
};

/**
 * 业务节点认证审核驳回
 * @param data 审核数据
 */
export const rejectBusinessNodeAuth = (data: Record<string, any>) => {
  return request({
    url: '/basic-support/node/reject',
    method: 'post',
    data
  });
};

/**
 * 业务节点批量审批
 * POST /basic-support/node/batch-audit
 * @param data items（recordId + approveId 必填；通过时附 nodeId、serviceNodeType）+ approved + message
 */
export const batchAuditBusinessNodeAuth = (data: ServiceNodeBatchAuditBo) => {
  return request({
    url: '/basic-support/node/batch-audit',
    method: 'post',
    data
  });
};
