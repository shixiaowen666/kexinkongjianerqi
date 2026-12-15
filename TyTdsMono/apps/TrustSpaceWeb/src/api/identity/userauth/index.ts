/**
 * 标题：      index.ts
 * 功能：      用户认证管理 - API接口
 * 说明：      用户认证审核相关的API接口
 * 当前版本：  1.1
 * 创建信息：  Created by 李杰 2026-07-14
 * 修改记录：
 * 修改人：    沈鑫
 *   -  2026-10-27：新增批量审批接口 batchAuditUserAuth（POST /basic-support/authAudit/batch-audit）
 */

import request from '@/utils/request';
import type {
  AuthAuditBatchHandleBo,
  UserAuthQuery,
  UserAuthVo,
  UserAuthDetailVo,
  UserAuthHandleForm,
  BusinessIdentityItem,
  UserVerifyRequest,
  UserVerifyResponse,
  CompanyVerifyRequest,
  CompanyVerifyResponse
} from './types';

export type {
  AuthAuditBatchHandleBo,
  UserAuthQuery,
  UserAuthVo,
  UserAuthDetailVo,
  UserAuthHandleForm,
  BusinessIdentityItem,
  UserVerifyRequest,
  UserVerifyResponse,
  CompanyVerifyRequest,
  CompanyVerifyResponse
};

/**
 * 查询用户认证管理列表
 * @param query 查询参数
 * @returns 列表数据
 */
export function fetchUserAuthList(query: UserAuthQuery): Promise<{ total: number; rows: UserAuthVo[] }> {
  return request({
    url: '/basic-support/authAudit/list',
    method: 'get',
    params: query
  });
}

/**
 * 导出用户认证管理列表
 * @param query 查询参数
 * @returns 文件流
 */
export function postUserAuthExport(query: UserAuthQuery): Promise<Blob> {
  return request({
    url: '/basic-support/authAudit/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  });
}

/**
 * 查询用户认证详情
 * @param applyId 申请ID(支持字符串以处理大整数)
 * @param subjectCategory 主体类别(可选)
 * @returns 详情数据
 */
export function getUserAuthDetail(applyId: number | string, subjectCategory?: string): Promise<{ data: UserAuthDetailVo }> {
  return request({
    url: `/basic-support/authAudit/detail/${applyId}`,
    method: 'get',
    params: { subjectCategory }
  });
}

/**
 * 身份核验
 * @param data 核验表单
 * @returns 核验结果
 */
export function postUserAuthVerify(data: UserAuthHandleForm): Promise<{ data: boolean }> {
  return request({
    url: '/basic-support/authAudit/verify',
    method: 'post',
    data
  });
}

/**
 * 审批通过
 * @param data 审批表单
 * @returns 操作结果
 */
export function postUserAuthApprove(data: UserAuthHandleForm): Promise<void> {
  return request({
    url: '/basic-support/authAudit/approve',
    method: 'post',
    data
  });
}

/**
 * 审批驳回
 * @param data 审批表单
 * @returns 操作结果
 */
export function postUserAuthReject(data: UserAuthHandleForm): Promise<void> {
  return request({
    url: '/basic-support/authAudit/reject',
    method: 'post',
    data
  });
}

/**
 * 个人二要素核验(阿里云) - 接口 523911002
 * POST /user/verify
 * @param data 姓名 + 身份证号
 */
export function postUserVerify(data: UserVerifyRequest): Promise<UserVerifyResponse> {
  return request({
    url: '/basic-support/user/verify',
    method: 'post',
    data
  });
}

/**
 * 用户认证批量审批
 * POST /basic-support/authAudit/batch-audit
 * @param data 批量办理参数：items（applyId + subjectCategory）+ approved + message
 */
export function batchAuditUserAuth(data: AuthAuditBatchHandleBo): Promise<void> {
  return request({
    url: '/basic-support/authAudit/batch-audit',
    method: 'post',
    data
  });
}

/**
 * 企业四要素核验(阿里云) - 接口 523911457
 * POST /user/verifyCompany
 * @param data 企业名称 + 信用代码 + 法人姓名 + 法人证件号 + 用户授权
 */
export function postCompanyVerify(data: CompanyVerifyRequest): Promise<CompanyVerifyResponse> {
  return request({
    url: '/basic-support/user/verifyCompany',
    method: 'post',
    data
  });
}
