import axios, { AxiosPromise } from 'axios';
import request, { globalHeaders } from '@/utils/request';
import { ConnectorInfoVO } from './types';

/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 查询连接器信息认证列表
 * @param query 查询条件
 */
export const listConnectorInfo = (query?: Record<string, any>) => {
  return request({
    url: '/basic-support/connConnectorApply/list',
    method: 'get',
    params: query
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 查询连接器信息认证列表
 * @param query 查询条件
 */
export const listConnectorNewInfo = (query?: Record<string, any>) => {
  return request({
    url: '/basic-support/connConnector/list',
    method: 'get',
    params: query
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 查询认证连接器详情
 * @param applyId 连接器主键
 */
export const getConnectorInfo = (applyId: string | number) => {
  return request({
    url: `/basic-support/connConnectorApply/${applyId}`,
    method: 'get'
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 查询连接器详情
 * @param connetorIds 连接器主键
 */
export const getConnectorNewInfo = (connectorId: string | number) => {
  return request({
    url: `/basic-support/connConnector/${connectorId}`,
    method: 'get'
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 新增连接器（注册）
 * @param data 表单数据，后端字段未确定前暂用宽松结构
 */
export const addConnectorInfo = (data: any) => {
  return request({
    url: '/basic-support/connConnector/submitAndFlowStart',
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 编辑连接器
 */
export const updateConnectorStatus = (data: any) => {
  return request({
    url: '/basic-support/connConnector',
    method: 'put',
    data
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 删除连接器
 */
export function deleteConnector(connectorIds: string | number): AxiosPromise<any> {
  return request({
    url: `/basic-support/connConnector/${connectorIds}`,
    method: 'put'
  });
}
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 根据连接器身份标识获取连接器详情
 */
export const getConnectorInfoByIdentityId = (identityId: string | number) => {
  return request({
    url: `/basic-support/connConnector/identityId/${identityId}`,
    method: 'get'
  });
};

/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 导出连接器信息列表
 */
export const exportConnectorInfoList = (): AxiosPromise<ConnectorInfoVO[]> => {
  return request({
    url: '/basic-support/connConnector/export',
    method: 'post'
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 接入连接器心跳信息接收接口
 */
export const getConnectorHeartBeat = (data: any) => {
  return request({
    url: '/basic-support/connConnector/ReportMonitorInfo',
    method: 'post',
    data
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 接入连接器服务地址查询接口
 */
export const getConnectorServerUrl = (data: any) => {
  return request({
    url: '/basic-support/connConnector/ServerUrlInfo',
    method: 'post',
    data
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 启用/禁用连接器
 */
export const changeConnectorStatus = (data: any) => {
  return request({
    url: '/basic-support/connConnector/changeStatus',
    method: 'put',
    data
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 已认证接入主体下拉（个人认证 finish / 企业 consumer 或 provider 已认证）
 * @param query 查询条件
 */
export const listCertifiedSubjectOptions = (query?: Record<string, any>) => {
  return request({
    url: '/basic-support/connConnector/certifiedSubjectOptions',
    method: 'get',
    params: query
  });
};
/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 连接器 CSR 签发证书
 */
export function issueCertificate(connectorId: string | number): AxiosPromise<any> {
  return request({
    url: `/basic-support/connConnector/issueCertificate/${connectorId}`,
    method: 'post'
  });
}

/**
 * @date 2026-07-16
 * @author 郭旭东
 * 下载连接器身份凭证证书
 */
export const downloadCertificate = (applyId: string | number) => {
  return axios({
    url: import.meta.env.VITE_APP_BASE_API + `/basic-support/connConnectorApply/downloadCertificate/${applyId}`,
    method: 'get',
    responseType: 'blob',
    headers: globalHeaders()
  });
};
/**
 * @date 2026-07-16
 * @author 郭旭东
 * 下载连接器身份凭证证书
 */
export const downloadNewCertificate = (connectorId: string | number) => {
  return axios({
    url: import.meta.env.VITE_APP_BASE_API + `/basic-support/connConnector/downloadCertificate/${connectorId}`,
    method: 'get',
    responseType: 'blob',
    headers: globalHeaders()
  });
};
/**
 * @date 2026-08-10
 * @author 曹奇虎
 * SAAS 连接器：生成租户并回填表单（调数据路由 4.1，CSR 自动上传 OSS）
 */
export function connConnectorSaas(): AxiosPromise<any> {
  return request({
    url: `/basic-support/connConnector/saas/generateTenant`,
    method: 'post'
  });
}
