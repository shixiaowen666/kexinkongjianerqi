import request from '@/utils/request';
import type {
  PersonAuthBriefVO,
  PersonCompanyAgentAddPayload,
  PersonCompanyAgentDetailVO,
  PersonCompanyAgentListResult,
  PersonCompanyAgentQuery,
  PersonCompanyAgentUpdatePayload
} from './types';

const baseUrl = '/data-trade/personCompanyAgent';

/**
 * @date 2026-08-08
 * @author 姚磊
 * 查询当前企业经办人列表
 * @param query 查询条件 经办人名称、登录账号、分页
 */
export const listPersonCompanyAgent = (query?: PersonCompanyAgentQuery) => {
  return request<PersonCompanyAgentListResult>({
    url: `${baseUrl}/list`,
    method: 'get',
    params: query
  });
};

/**
 * @date 2026-08-08
 * @author 姚磊
 * 获取经办人详细信息（编辑回显）
 * @param agentId 经办人主键
 */
export const getPersonCompanyAgent = (agentId: string | number) => {
  return request<PersonCompanyAgentDetailVO>({
    url: `${baseUrl}/${agentId}`,
    method: 'get'
  });
};

/**
 * @date 2026-08-08
 * @author 姚磊
 * 按个人 identityId 查询认证姓名、手机号（绑定经办人回填）
 * @param personIdentityId 个人主体身份标识
 */
export const getPersonAuthBrief = (personIdentityId: string) => {
  return request<PersonAuthBriefVO>({
    url: `${baseUrl}/personAuthBrief`,
    method: 'get',
    params: { personIdentityId }
  });
};

/**
 * @date 2026-08-08
 * @author 姚磊
 * 绑定经办人
 * @param data 绑定入参（身份标识、凭证、菜单/数据权限等）
 */
export const addPersonCompanyAgent = (data: PersonCompanyAgentAddPayload) => {
  return request({
    url: baseUrl,
    method: 'post',
    data
  });
};

/**
 * @date 2026-08-08
 * @author 姚磊
 * 修改经办人（仅菜单权限、数据权限）
 * @param data 修改入参（agentId + menuPerms + dataScope）
 */
export const updatePersonCompanyAgent = (data: PersonCompanyAgentUpdatePayload) => {
  return request({
    url: baseUrl,
    method: 'put',
    data
  });
};

/**
 * @date 2026-08-08
 * @author 姚磊
 * 删除经办人（注销）
 * @param agentIds 主键，多个用逗号拼接
 */
export const delPersonCompanyAgent = (agentIds: string | number) => {
  return request({
    url: `${baseUrl}/${agentIds}`,
    method: 'put'
  });
};

/**
 * 下载经办人凭证 ZIP（private_key.pem、certificate.pem）
 * GET /personCompanyAgent/downloadCredential/{agentId}
 * @param agentId 经办人主键
 */
export const downloadPersonCompanyAgentCredential = (agentId: string | number) => {
  return request({
    url: `${baseUrl}/downloadCredential/${agentId}`,
    method: 'get',
    responseType: 'blob'
  });
};
