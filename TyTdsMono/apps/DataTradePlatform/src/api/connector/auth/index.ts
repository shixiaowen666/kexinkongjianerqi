import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { ConnectorInfoVO } from './types';
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 办理任务审核通过
 * @param data 审核参数（taskId, message）
 */
export function completeTask(data: any) {
  return request({
    url: '/workflow/task/completeTask',
    method: 'post',
    data
  });
}

/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 驳回审批
 * @param data 审核参数（taskId, message）
 */
export function backProcess(data: any) {
  return request({
    url: '/workflow/task/backProcess',
    method: 'post',
    data
  });
}

/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 获取流程图，流程记录
 * @param businessId 业务主键
 * @param responseId 响应ID（响应数商状子表场景额外参数，可选）
 */
export const flowHisTaskList = (businessId: string | number, responseId?: string | number): AxiosPromise<any> => {
  return request({
    url: `/workflow/instance/flowHisTaskList/${businessId}`,
    method: 'get',
    params: responseId ? { responseId } : undefined
  });
};

/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 查询连接器信息列表
 * @param query 查询条件
 */
export const listConnectorInfo = (query?: Record<string, any>) => {
  return request({
    url: '/data-trade/connConnectorApply/list',
    method: 'get',
    params: query
  });
};

/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 查询连接器详情
 * @param applyId 连接器主键
 */
export const getConnectorInfo = (applyId: string | number) => {
  return request({
    url: `/data-trade/connConnectorApply/${applyId}`,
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
    url: '/data-trade/connConnectorApply/submitAndFlowStart',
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
    url: '/data-trade/connConnectorApply',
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
    url: `/data-trade/connConnectorApply/${connectorIds}`,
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
    url: `/data-trade/connConnectorApply/identityId/${identityId}`,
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
    url: '/data-trade/connConnectorApply/export',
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
    url: '/data-trade/connConnectorApply/ReportMonitorInfo',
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
    url: '/data-trade/connConnectorApply/ServerUrlInfo',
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
    url: '/data-trade/connConnectorApply/changeStatus',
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
    url: '/data-trade/connConnectorApply/certifiedSubjectOptions',
    method: 'get',
    params: query
  });
};
/**
 * @date 2026-07-07
 * @author 曹奇虎
 * 下载连接器已签发的证书。
 * @param applyId 连接器主键
 */
export const downloadCertificate = (applyId: string | number): AxiosPromise<any> => {
  return request({
    url: `/data-trade/connConnectorApply/downloadCertificate/${applyId}`,
    method: 'get'
  });
};
