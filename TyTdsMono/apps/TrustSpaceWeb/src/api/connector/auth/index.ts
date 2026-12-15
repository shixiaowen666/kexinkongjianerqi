/**
 * 标题：      connector/auth/index.ts
 * 功能：      连接器认证管理 - API接口
 * 说明：      连接器认证审核走工作流任务办理：completeTask 通过、backProcess 驳回、batchAuditTask 批量审批
 * 当前版本：   1.1
 * 创建信息：   Created by 曹奇虎 2026-07-07
 * 修改记录：
 * 修改人：     沈鑫
 *   -  2026-10-27：新增批量审批接口 batchAuditTask（POST /workflow/task/batchAudit）；补充文件头信息块
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { BatchTaskAuditBo } from './types';

export type { BatchTaskAuditBo };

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
 */
export const flowHisTaskList = (businessId: string | number): AxiosPromise<any> => {
  return request({
    url: `/workflow/instance/flowHisTaskList/${businessId}`,
    method: 'get'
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
    url: `/basic-support/connConnectorApply/downloadCertificate/${applyId}`,
    method: 'get'
  });
};

/**
 * 连接器认证批量审批
 * POST /workflow/task/batchAudit
 * @param data taskIds（列表行 currentTaskId）+ approved + message
 */
export const batchAuditTask = (data: BatchTaskAuditBo) => {
  return request({
    url: '/workflow/task/batchAudit',
    method: 'post',
    data
  });
};
