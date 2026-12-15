/**
 * 标题：      index.ts
 * 功能：      用户信息管理 - API接口
 * 说明：      用户信息管理相关的API接口
 * 当前版本：  1.0
 * 开发信息：  Created by 李杰 2026-07-14
 */

import request from '@/utils/request';
import type { AxiosResponse } from 'axios';
import type {
  UserInfoQuery,
  TradeUserManageVo,
  TradeUserManageDetailVo,
  TradeUserEditBo,
  TradeUserResetPwdBo,
  BusinessIdentityItem,
  CustomerManagerVo
} from './types';

// 导出类型,供其他文件使用
export type {
  UserInfoQuery,
  TradeUserManageVo,
  TradeUserManageDetailVo,
  TradeUserEditBo,
  TradeUserResetPwdBo,
  BusinessIdentityItem,
  CustomerManagerVo
};

/**
 * 查询用户信息管理列表
 * @param query 查询参数
 * @returns 列表数据
 */
export function fetchUserInfoList(query: UserInfoQuery): Promise<{ total: number; rows: TradeUserManageVo[] }> {
  return request({
    url: '/basic-support/user/list',
    method: 'get',
    params: query
  });
}

/**
 * 导出用户信息管理列表
 * @param query 查询参数
 * @returns 文件流
 */
export function postUserInfoExport(query: UserInfoQuery): Promise<Blob> {
  return request({
    url: '/basic-support/user/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  });
}

/**
 * 查询用户信息详情
 * @param userId 用户ID(支持字符串以处理大整数)
 * @returns 详情数据
 */
export function getUserInfoDetail(userId: number | string): Promise<{ data: TradeUserManageDetailVo }> {
  return request({
    url: '/basic-support/user/detail',
    method: 'get',
    params: { userId }
  });
}

/**
 * 编辑用户信息
 * @param data 编辑表单数据
 * @returns 操作结果
 */
export function postUserInfoEdit(data: TradeUserEditBo): Promise<void> {
  return request({
    url: '/basic-support/user/edit',
    method: 'post',
    data
  });
}

/**
 * 重置密码
 * @param data 重置密码表单数据
 * @returns 操作结果
 */
export function postUserInfoResetPwd(data: TradeUserResetPwdBo): Promise<void> {
  return request({
    url: '/basic-support/user/resetPwd',
    method: 'post',
    data
  });
}

/**
 * 禁用用户
 * @param userId 用户ID(支持字符串以处理大整数)
 * @returns 操作结果
 */
export function postUserInfoDisable(userId: number | string): Promise<void> {
  return request({
    url: '/basic-support/user/disable',
    method: 'post',
    params: { userId }
  });
}

/**
 * 启用用户
 * @param userId 用户ID(支持字符串以处理大整数)
 * @returns 操作结果
 */
export function postUserInfoEnable(userId: number | string): Promise<void> {
  return request({
    url: '/basic-support/user/enable',
    method: 'post',
    params: { userId }
  });
}

/**
 * 强制注销
 * @param userId 用户ID(支持字符串以处理大整数)
 * @returns 操作结果
 */
export function postUserInfoForceCancel(userId: number | string): Promise<void> {
  return request({
    url: '/basic-support/user/forceCancel',
    method: 'post',
    params: { userId }
  });
}

/**
 * 下载用户身份凭证
 * 按个人/企业取主表私钥与签发证书, 下载 ZIP(private_key.pem、certificate.pem)
 * 通过统一 request 获取完整响应，以便读取 download-filename
 * @param userId 用户ID(支持字符串以处理大整数)
 */
export const downloadUserCredential = (userId: number | string): Promise<AxiosResponse<Blob>> => {
  return request({
    url: '/basic-support/user/downloadCredential',
    method: 'get',
    params: { userId },
    responseType: 'blob',
    headers: { returnFullResponse: true }
  });
};

/**
 * 下载经办人凭证
 * 传入经办人主键 agentId, 下载 ZIP(private_key.pem、certificate.pem)
 * 通过统一 request 获取完整响应，以便读取 download-filename
 * @param agentId 经办人主键(支持字符串以处理大整数)
 */
export const downloadAgentCredential = (agentId: number | string): Promise<AxiosResponse<Blob>> => {
  return request({
    url: '/basic-support/user/downloadAgentCredential',
    method: 'get',
    params: { agentId },
    responseType: 'blob',
    headers: { returnFullResponse: true }
  });
};

/**
 * 查询客户经理下拉
 * 查询角色为 khjl、账号状态正常的用户，供推荐人等下拉选择
 * @returns 客户经理下拉列表
 */
export function getCustomerManagers(): Promise<{ data: CustomerManagerVo[] }> {
  return request({
    url: '/basic-support/user/customerManagers',
    method: 'get'
  });
}
