/**
 * 标题：         myIdentity/index.ts
 * 功能：         用户中心「我的身份」模块接口封装
 * 说明：         主体身份查询、基础信息变更、needSupply 校验、连接器注册/进度、身份开通、企业迁移历史附件等
 * 当前版本：     1.0
 * 创建人：       姚磊
 * 创建信息：     Created on 2026-07-25
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-11-23：创建：整理历史接口并补充文件头；新增企业迁移历史附件查询 getCompanyMigrationAuthFiles
 */
import { AxiosPromise } from 'axios';
import request from '@/utils/request';
import type {
  CompanyAuthNeedSupplyVO,
  CompanyBasicInfoUpdatePayload,
  CompanyMigrationAuthFileVO,
  ConnectorProgressDetailVO,
  ConnectorRegisterPayload,
  ConnectorRegisterProgressVO,
  OpenConsumerPayload,
  OpenProviderPayload,
  OpenServicePayload,
  PersonBasicInfoUpdatePayload,
  SaasGenerateTenantVO,
  UpdatePasswordPayload
} from './types';

const baseUrl = '/data-trade';
const identityUrl = `${baseUrl}/user/identity`;

/**
 * @date 2026-07-25
 * @author 姚磊
 * 获取当前登录用户主体身份信息
 */
export const getCurrentUserIdentity = (): AxiosPromise<any> => {
  return request({
    url: identityUrl,
    method: 'get'
  });
};

/**
 * @date 2026-07-25
 * @author 姚磊
 * 变更个人身份基础信息
 * @param data 个人身份基础信息入参
 */
export const updatePersonBasicInfo = (data: PersonBasicInfoUpdatePayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/personAuthApply/updateBasicInfo`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-25
 * @author 姚磊
 * 变更企业法人/组织基础信息
 * @param data 企业身份基础信息入参
 */
export const updateCompanyBasicInfo = (data: CompanyBasicInfoUpdatePayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/companyAuthApply/updateBasicInfo`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-10-19
 * 查询当前登录用户是否存在未填写的企业基础信息必填项
 * GET /data-trade/companyAuthApply/needSupply
 * @returns needSupply：true-需要补充（强制跳转企业认证向导补充模式）；false-无需补充（正常进入系统）
 *          applyId：待补充申请主表 apply_id（needSupply 为 true 时有值）
 */
export const getCompanyAuthNeedSupply = (): AxiosPromise<CompanyAuthNeedSupplyVO> => {
  return request({
    url: `${baseUrl}/companyAuthApply/needSupply`,
    method: 'get',
    headers: { silent: 'true' }
  });
};

/**
 * @date 2026-11-23
 * 查询企业迁移历史认证附件（企业认证补充模式展示用，仅预览、无需上传）
 * GET /data-trade/companyMigration/authFiles/{identityId}
 * @param identityId 主体身份标识（取 GET /user/identity → companyApply.identityId）
 * @returns 附件列表（fileType/ossId/url/originalName/oldFileName）
 */
export const getCompanyMigrationAuthFiles = (identityId: string | number): AxiosPromise<CompanyMigrationAuthFileVO[]> => {
  return request({
    url: `${baseUrl}/companyMigration/authFiles/${identityId}`,
    method: 'get'
  });
};

/**
 * @date 2026-07-25
 * @author 姚磊
 * 修改当前登录用户密码
 * @param data 修改密码入参
 */
export const updateCurrentUserPwd = (data: UpdatePasswordPayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/user/updatePwd`,
    method: 'put',
    data
  });
};

/**
 * @date 2026-07-25
 * @author 姚磊
 * 下载可信身份凭证
 */
export const downloadTrustedIdentityCredential = (): AxiosPromise<Blob> => {
  return request({
    url: `${baseUrl}/user/downloadTrustedIdentityCredential`,
    method: 'get',
    responseType: 'blob'
  });
};

/**
 * @date 2026-07-26
 * @author 姚磊
 * 注册连接器
 * @param data 连接器注册入参
 */
export const submitConnectorAndStartFlow = (data: ConnectorRegisterPayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/connConnector/submitAndFlowStart`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-08-13
 * @author 姚磊
 * 提交连接器编辑申请并启动审批
 */
export const submitConnectorUpdate = (data: ConnectorRegisterPayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/connConnector/submitUpdate`,
    method: 'put',
    data
  });
};

/**
 * @date 2026-08-13
 * @author 姚磊
 * 提交连接器注销申请并启动审批
 */
export const submitConnectorCancel = (connectorId: string | number): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/connConnector/submitCancel/${connectorId}`,
    method: 'put'
  });
};

/**
 * @date 2026-08-13
 * @author 姚磊
 * 获取连接器详情（编辑回填）
 */
export const getConnectorDetail = (connectorId: string | number): AxiosPromise<ConnectorProgressDetailVO> => {
  return request({
    url: `${baseUrl}/connConnector/${connectorId}`,
    method: 'get'
  });
};

/**
 * @date 2026-08-13
 * @author 姚磊
 * SAAS 连接器：我的身份-注册连接器表单回显
 */
export const connConnectorSaas = (): AxiosPromise<SaasGenerateTenantVO> => {
  return request({
    url: `${baseUrl}/connConnector/saas/generateTenant`,
    method: 'post'
  });
};

/**
 * @date 2026-07-26
 * @author 姚磊
 * 获取连接器注册审批进度
 * @param connectorId 连接器主键
 */
export const getConnectorRegisterProgress = (connectorId: string | number): AxiosPromise<ConnectorRegisterProgressVO> => {
  return request({
    url: `${baseUrl}/connConnector/${connectorId}/progress`,
    method: 'get'
  });
};

/**
 * @date 2026-08-14
 * @author 姚磊
 * 连接器申请（查看详情）
 */
export const getConnectorApplyDetail = (applyId: string | number): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/connConnectorApply/${applyId}`,
    method: 'get'
  });
};

/**
 * @date 2026-07-27
 * @author 姚磊
 * 撤销连接器注册审批
 * @param businessId 进度接口返回的 applyId
 */
export const cancelConnectorAuth = (businessId: string | number): AxiosPromise<void> => {
  return request({
    url: '/workflow/instance/cancelProcessApply',
    method: 'put',
    data: { businessId: String(businessId) }
  });
};

/**
 * @date 2026-07-27
 * @author 姚磊
 * 开通使用方身份（仅提交证明材料）
 * @param data applyId + consumerTradeUrl + consumerSecurityUrl + consumerOtherUrl?
 */
export const openConsumerIdentity = (data: OpenConsumerPayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/companyAuthApply/openConsumer`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-27
 * @author 姚磊
 * 开通提供方身份（仅提交证明材料）
 * @param data applyId + providerTradeUrl + providerSecurityUrl + providerOtherUrl?
 */
export const openProviderIdentity = (data: OpenProviderPayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/companyAuthApply/openProvider`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-27
 * @author 姚磊
 * 开通服务商身份（仅提交证明材料）
 * @param data applyId + dtServiceType + serviceCapabilityUrl + serviceCreditUrl + serviceOtherUrl?
 */
export const openServiceIdentity = (data: OpenServicePayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/companyAuthApply/openService`,
    method: 'post',
    data
  });
};
