/**
 * 标题：      index.ts
 * 功能：      主体身份认证模块接口
 * 说明：      汇总认证流程各页面所需接口；表单类型见 sharedFormTypes / individualFormTypes / enterpriseFormTypes
 *
 * 页面与接口映射：
 * - login.vue / permission.ts                   → getUserVerificationStatus
 * - shared/components/basicInfoStep.vue         → listRecommenderOptions
 * - components/imageUploadField.vue             → uploadVerificationImage
 * - Enterprise components/foundationInfoStep.vue → verifyBusinessLicenseUnique
 * - Enterprise foundationInfoStep.vue（信用代码失焦）→ checkCreditCodeAvailable
 * - individual foundationInfoStep.vue（证件号失焦）→ checkCertNoAvailable
 * - individualEntityVerification/index.vue（第 2 步下一步）→ verifyPersonIdentity (POST /user/verify)
 * - EnterpriseEntityVerification/index.vue（第 2 步下一步）→ verifyCompanyIdentity (POST /user/verifyCompany)
 * - individualEntityVerification/index.vue      → submitIndividualVerification (POST /personAuthApply)
 * - EnterpriseEntityVerification/index.vue      → submitEnterpriseVerification (POST /companyAuthApply)
 * - utils/accountVerification/templateDownload.ts → listDataTradeWebsiteTemplates（认证指南）
 * - views/login.vue → listDataTradeWebsiteAgreements（configFileType=1 用户服务协议预览）
 * - utils/accountVerification/businessLicenseVerify.ts → downloadExplanationDocumentTemplate
 * - approvalStatus/index.vue                    → getMyPersonAuthApply, withdrawPersonAuthApply
 *
 * 开发信息：   Created by 郭旭东 2026-07-02；2026-08-07 移除未接入的认证记录与文档上传接口
 * 修改记录：
 *   - 2026-09-23：个人证件号重复校验改为 GET /user/checkCertNo（与企业信用代码接口拆分） (修改人：郭旭东)
 *   - 2026-09-23：新增 listDataTradeWebsiteTemplates（认证指南模版，按 status/configFileType 查 ossId） (修改人：郭旭东)
 *   - 2026-09-24：登录页协议预览接入；误将 templates 改为 agreements (修改人：郭旭东)
 *   - 2026-09-29：认证指南恢复 templates，协议单独走 agreements (修改人：郭旭东)
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';

const baseUrl = 'data-trade';
import type {
  BusinessLicenseVerifyParams,
  BusinessLicenseVerifyResult,
  CompanyAuthApplyPayload,
  CompanyAuthSupplyInfoPayload,
  CompanyIdentityVerifyParams,
  CompanyIdentityVerifyVO,
  CustomerManagerVO,
  DataTradeWebsiteTemplateQuery,
  DataTradeWebsiteTemplateVO,
  PersonAuthApplyPayload,
  PersonIdentityVerifyParams,
  PersonIdentityVerifyVO,
  UserVerificationStatusVO,
  PersonAuthWithdrawPayload,
  PersonAuthApplyMineVO,
  VerificationFileUploadVO,
  VerificationSubmitVO,
  VerificationTemplateType
} from './types';

// ---------------------------------------------------------------------------
// 认证状态（登录后首要接口：先于 getRouters 调用）
// ---------------------------------------------------------------------------

/**
 * 查询当前用户认证状态
 *
 * GET {baseUrl}/user/status
 *
 * 调用时机：login 成功且 getInfo 之后；permission 守卫中 statusLoaded 为 false 时。
 *
 * 必须在 generateRoutes（getRouters）之前调用：
 * enrollType 为 1/2/3 时不应再请求菜单接口，否则空菜单会导致路由守卫循环。
 *
 * 使用页面：login.vue、permission.ts（经 syncSubjectIdentityStatus）
 */
export const getUserVerificationStatus = (): AxiosPromise<UserVerificationStatusVO> => {
  return request({
    url: baseUrl + '/user/status',
    method: 'get',
    headers: { silent: 'true' }
  });
};

// ---------------------------------------------------------------------------
// 认证公共页
// ---------------------------------------------------------------------------

/**
 * 查询推荐人（客户经理）选项
 * GET {baseUrl}/user/customerManagers
 * 使用页面：shared/components/basicInfoStep.vue
 */
export const listRecommenderOptions = (): AxiosPromise<CustomerManagerVO[]> => {
  return request({
    url: baseUrl + '/user/customerManagers',
    method: 'get'
  });
};

// ---------------------------------------------------------------------------
// 文件上传（统一走资源中心 OSS）
// ---------------------------------------------------------------------------

/**
 * 上传认证图片（证件照、营业执照等）
 * POST /resource/oss/upload
 * 使用页面：components/imageUploadField.vue
 */
export const uploadVerificationImage = (file: File): AxiosPromise<VerificationFileUploadVO> => {
  const formData = new FormData();
  formData.append('file', file);
  return request({
    url: '/resource/oss/upload',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
      repeatSubmit: false
    }
  });
};

// ---------------------------------------------------------------------------
// 企业认证 - 营业执照校验
// ---------------------------------------------------------------------------

/**
 * 校验营业执照对应主体是否唯一
 * POST {baseUrl}/company/businessLicense/verify
 * 使用页面：utils/accountVerification/businessLicenseVerify.ts
 */
export const verifyBusinessLicenseUnique = async (params: BusinessLicenseVerifyParams): Promise<BusinessLicenseVerifyResult> => {
  if (!params.licenseFile) {
    return { unique: true };
  }
  const res = (await request({
    url: baseUrl + '/company/businessLicense/verify',
    method: 'post',
    data: params
  })) as { data?: BusinessLicenseVerifyResult };
  return res.data ?? { unique: true };
};

/**
 * 检查主体标识码是否可添加（企业统一社会信用代码）
 * GET {baseUrl}/user/checkCreditCode?creditCode=
 * 使用页面：EnterpriseEntityVerification/foundationInfoStep.vue（信用代码失焦且格式校验通过后）
 *
 * 约定：data === true 可添加；data === false 已被占用。
 * 兼容对象字段：available / canAdd / unique / exists。
 */
export const checkCreditCodeAvailable = async (creditCode: string): Promise<boolean> => {
  const code = String(creditCode || '').trim();
  if (!code) {
    return false;
  }
  const res = (await request({
    url: baseUrl + '/user/checkCreditCode',
    method: 'get',
    params: { creditCode: code }
  })) as {
    data?: boolean | { available?: boolean; canAdd?: boolean; exists?: boolean; unique?: boolean };
  };

  return resolveSubjectCodeAvailable(res?.data);
};

/**
 * 检查个人证件号码是否可添加
 * GET {baseUrl}/user/checkCertNo?certNo=
 * 使用页面：individualEntityVerification/foundationInfoStep.vue（证件号失焦且格式校验通过后）
 *
 * 约定：data === true 可添加；data === false 已被占用。
 * 兼容对象字段：available / canAdd / unique / exists。
 */
export const checkCertNoAvailable = async (certNo: string): Promise<boolean> => {
  const code = String(certNo || '').trim();
  if (!code) {
    return false;
  }
  const res = (await request({
    url: baseUrl + '/user/checkCertNo',
    method: 'get',
    params: { certNo: code }
  })) as {
    data?: boolean | { available?: boolean; canAdd?: boolean; exists?: boolean; unique?: boolean };
  };

  return resolveSubjectCodeAvailable(res?.data);
};

/**
 * 解析主体标识码 / 证件号占用校验接口的 data 字段
 * @returns true 可添加；false 已被占用
 */
const resolveSubjectCodeAvailable = (data?: boolean | { available?: boolean; canAdd?: boolean; exists?: boolean; unique?: boolean }): boolean => {
  // 明确约定：data=false 表示已被占用，不可进入下一步
  if (data === false) {
    return false;
  }
  if (data === true) {
    return true;
  }
  if (data && typeof data === 'object') {
    if (typeof data.available === 'boolean') return data.available;
    if (typeof data.canAdd === 'boolean') return data.canAdd;
    if (typeof data.unique === 'boolean') return data.unique;
    if (typeof data.exists === 'boolean') return !data.exists;
  }
  // 请求成功且无明确否决字段时视为可添加
  return true;
};

// ---------------------------------------------------------------------------
// 身份核验（阿里身份及企业认证）
// ---------------------------------------------------------------------------

/**
 * 身份证姓名与号码二要素核验
 * POST {baseUrl}/user/verify
 * 使用页面：individualEntityVerification/index.vue（第 2 步「下一步」，经 ensurePersonIdentityVerified）
 */
export const verifyPersonIdentity = async (data: PersonIdentityVerifyParams): Promise<PersonIdentityVerifyVO | null> => {
  const res = (await request({
    url: baseUrl + '/user/verify',
    method: 'post',
    data,
    headers: {
      // 核验失败后需原地重试，不参与防重复提交拦截
      repeatSubmit: false
    }
  })) as { data?: PersonIdentityVerifyVO };
  return res.data ?? null;
};

/**
 * 企业名称、企业证件号、法人姓名和法人身份证号四要素核验
 * POST {baseUrl}/user/verifyCompany
 * 使用页面：EnterpriseEntityVerification/index.vue（第 2 步「下一步」，经 ensureCompanyIdentityVerified）
 */
export const verifyCompanyIdentity = async (data: CompanyIdentityVerifyParams): Promise<CompanyIdentityVerifyVO | null> => {
  const res = (await request({
    url: baseUrl + '/user/verifyCompany',
    method: 'post',
    data: { userAuthorization: true, ...data },
    headers: {
      repeatSubmit: false
    }
  })) as { data?: CompanyIdentityVerifyVO };
  return res.data ?? null;
};

// ---------------------------------------------------------------------------
// 认证提交
// ---------------------------------------------------------------------------

/**
 * 提交个人认证申请
 * POST {baseUrl}/personAuthApply
 * 使用页面：individualEntityVerification/index.vue
 */
export const submitIndividualVerification = (data: PersonAuthApplyPayload): AxiosPromise<VerificationSubmitVO> => {
  return request({
    url: baseUrl + '/personAuthApply',
    method: 'post',
    data,
    headers: {
      // 入参含证件照/承诺函 URL，体积大，不走防重复提交的 sessionStorage 缓存
      repeatSubmit: false
    }
  });
};

/**
 * 提交企业认证申请
 * POST {baseUrl}/companyAuthApply
 * 使用页面：EnterpriseEntityVerification/index.vue
 */
export const submitEnterpriseVerification = (data: CompanyAuthApplyPayload): AxiosPromise<VerificationSubmitVO | null> => {
  return request({
    url: baseUrl + '/companyAuthApply',
    method: 'post',
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 企业信息补充提交（迁移存量企业补充认证信息）
 * POST {baseUrl}/companyAuthApply/supplyAuthInfo
 * 入参对齐企业主体注册接口（主体信息+推荐人+身份材料），额外携带 applyId
 * 使用页面：EnterpriseEntityVerification/index.vue（补充模式分支）
 */
export const submitEnterpriseSupplyAuthInfo = (data: CompanyAuthSupplyInfoPayload): AxiosPromise<VerificationSubmitVO | null> => {
  return request({
    url: baseUrl + '/companyAuthApply/supplyAuthInfo',
    method: 'post',
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

// ---------------------------------------------------------------------------
// 模版下载
// ---------------------------------------------------------------------------

/**
 * 查询官网已启用的业务模版（认证指南等）
 * GET /data-trade/dataTradeWebsite/templates
 * 使用页面：utils/accountVerification/templateDownload.ts
 *
 * @param params.status 传 1 查已启用
 * @param params.configFileType 2 使用方 / 3 提供方 / 4 服务商（1 为交付方式说明模版）
 */
export const listDataTradeWebsiteTemplates = (params: DataTradeWebsiteTemplateQuery): AxiosPromise<DataTradeWebsiteTemplateVO[]> => {
  return request({
    url: `/${baseUrl}/dataTradeWebsite/templates`,
    method: 'get',
    params
  });
};

/**
 * 查询官网已启用的协议文件（用户服务协议等）
 * GET /data-trade/dataTradeWebsite/agreements
 * 使用页面：views/login.vue
 *
 * @param params.status 传 1 查已启用
 * @param params.configFileType 1 用户服务协议 / 2 数据产品交易协议
 */
export const listDataTradeWebsiteAgreements = (params: DataTradeWebsiteTemplateQuery): AxiosPromise<DataTradeWebsiteTemplateVO[]> => {
  return request({
    url: `/${baseUrl}/dataTradeWebsite/agreements`,
    method: 'get',
    params
  });
};

/**
 * 下载认证相关模版文件（说明文件等）
 * GET /accountVerification/template/download
 * 认证指南模版见 utils/templateDownload.ts（走 listDataTradeWebsiteTemplates + oss 下载）
 */
export const downloadVerificationTemplate = (templateType: VerificationTemplateType) => {
  return request({
    url: '/accountVerification/template/download',
    method: 'get',
    params: { templateType },
    responseType: 'blob'
  });
};

/**
 * 下载主体重复说明文件模版
 * 使用页面：utils/accountVerification/businessLicenseVerify.ts
 */
export const downloadExplanationDocumentTemplate = () => {
  return downloadVerificationTemplate('explanation');
};

// ---------------------------------------------------------------------------
// 审批状态
// ---------------------------------------------------------------------------

/**
 * 撤销申请
 * POST {baseUrl}/personAuthApply/withdraw
 * 使用页面：approvalStatus/index.vue
 */
export const withdrawPersonAuthApply = (data: PersonAuthWithdrawPayload): AxiosPromise<void> => {
  return request({
    url: baseUrl + '/authAudit/cancel',
    method: 'post',
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 查询当前登录人的认证审批进度
 * GET {baseUrl}/personAuthApply/mine（需 token，request 拦截器自动携带）
 * 使用页面：approvalStatus/index.vue
 */
export const getMyPersonAuthApply = (): AxiosPromise<PersonAuthApplyMineVO> => {
  return request({
    url: baseUrl + '/user/authProgress',
    method: 'get'
  });
};

export type * from './types';
export type * from './sharedFormTypes';
export type * from './individualFormTypes';
export type * from './enterpriseFormTypes';
export { isUploadedDocFile } from './sharedFormTypes';
export { createIndividualVerificationForm, INDIVIDUAL_VERIFICATION_STEP_ITEMS } from './individualFormTypes';
export { createEnterpriseVerificationForm, ENTERPRISE_VERIFICATION_STEP_ITEMS } from './enterpriseFormTypes';
