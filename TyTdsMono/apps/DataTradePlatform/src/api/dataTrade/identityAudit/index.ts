/*
  标题：         index.ts
  功能：         身份审核API接口
  说明：         身份审核相关的API函数定义
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-18
  修改记录：
  修改人：        李杰
    -  2026-07-08：初始化API接口
    -  2026-07-08：添加导出身份审核列表接口
    -  2026-07-08：添加身份审核详情接口
    -  2026-07-08：修改详情接口路径，applyId改为路径参数，subjectCategory改为可选
    -  2026-07-08：修复审核状态样式显示问题
    -  2026-07-08：修复长整型精度丢失问题，applyId支持字符串类型
 */

import request from '@/utils/request';
import type {
  AuthAuditBatchHandleBo,
  AuthAuditBatchItem,
  IdentityAuditQueryParams,
  IdentityAuditListResponse,
  IdentityAuditDetailParams,
  IdentityAuditDetailResponse
} from './types';

/**
 * 查询身份审核列表
 * @param params 查询参数
 * @returns 身份审核列表响应
 */
export const fetchIdentityAuditList = (params?: IdentityAuditQueryParams): Promise<IdentityAuditListResponse> => {
  return request({
    url: '/data-trade/authAudit/list',
    method: 'get',
    params
  });
};

/**
 * 导出身份审核列表
 * @param params 查询参数（筛选条件与列表一致）
 * @returns 文件流
 */
export const exportIdentityAuditList = (params?: IdentityAuditQueryParams): Promise<any> => {
  return request({
    url: '/data-trade/authAudit/export',
    method: 'post',
    params,
    responseType: 'blob'
  });
};

/**
 * 查询身份审核详情
 * @param params 查询参数（applyId 必填，作为路径参数；subjectCategory 可选）
 * @returns 身份审核详情响应
 */
export const getIdentityAuditDetail = (params: IdentityAuditDetailParams): Promise<IdentityAuditDetailResponse> => {
  const { applyId, subjectCategory } = params;

  // 构建 query 参数（只包含可选的 subjectCategory）
  const queryParams: Record<string, string> = {};
  if (subjectCategory) {
    queryParams.subjectCategory = subjectCategory;
  }

  return request({
    url: `/data-trade/authAudit/detail/${applyId}`, // applyId 作为路径参数
    method: 'get',
    params: queryParams // subjectCategory 作为 query 参数（可选）
  });
};

/**
 * 审批通过 - 身份审核专用接口
 * @param data 审批参数
 */
export const completeIdentityAudit = (data: {
  applyId: number | string; // ⚠️ 支持字符串避免长整型精度丢失
  subjectCategory: string;
  taskId?: number;
  message?: string;
}): Promise<void> => {
  return request({
    url: '/data-trade/authAudit/approve',
    method: 'post',
    data
  });
};

/**
 * 审批驳回 - 身份审核专用接口
 * @param data 驳回参数
 */
export const rejectIdentityAudit = (data: {
  applyId: number | string; // ⚠️ 支持字符串避免长整型精度丢失
  subjectCategory: string;
  taskId?: number;
  message: string;
}): Promise<void> => {
  return request({
    url: '/data-trade/authAudit/reject',
    method: 'post',
    data
  });
};

/**
 * 下载OSS对象存储文件
 * @param ossId OSS对象ID
 * @returns 文件blob
 */
export const downloadOssFile = (ossId: string | number) => {
  return request({
    url: `/resource/oss/download/${ossId}`,
    method: 'get',
    responseType: 'blob'
  });
};

/**
 * 下载用户可信身份凭证（私钥 + 签发证书 ZIP）
 * @param identityId 用户主体身份标识 identityId
 * @returns 文件blob（application/zip）
 */
export const downloadTrustedCredential = (identityId: string) => {
  return request({
    url: `/data-trade/authAudit/downloadCredential/${identityId}`,
    method: 'get',
    responseType: 'blob'
  });
};

/**
 * 批量身份审核
 * POST /data-trade/authAudit/batch-audit
 * @param data 批量办理参数
 */
export const batchAuditIdentity = (data: AuthAuditBatchHandleBo): Promise<void> => {
  return request({
    url: '/data-trade/authAudit/batch-audit',
    method: 'post',
    data
  });
};
