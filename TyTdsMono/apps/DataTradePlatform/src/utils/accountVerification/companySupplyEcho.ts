/**
 * 标题：      companySupplyEcho.ts
 * 功能：      企业信息补充模式（needSupply）回显字段映射
 * 说明：
 *   登录后 needSupply 为 true 时进入企业认证向导「补充模式」，复用向导三步表单，
 *   提交 POST /companyAuthApply/supplyAuthInfo（入参=注册入参+applyId，由
 *   verificationSubmit.buildCompanyAuthSupplyInfoPayload 组装）。本文件仅负责回显：
 *
 *   两侧字段名不一致（companyApply 用 legalRep* / registeredAddress / establishDate，
 *   向导表单用 legalPerson* / address / establishmentDate），映射集中在
 *   mapCompanyApplyToFoundationInfo：companyApply（GET /user/identity）→ 向导表单（回显）。
 *
 *   图片字段语义与 ImageUploadField 一致：存 ossId（兼容历史 url），回显时校验可预览性，
 *   不可预览则置空显示上传口，避免裂图（与 CompanyBasicInfoEdit.toUploadValue 行为一致）。
 * 使用页面：  EnterpriseEntityVerification/index.vue（补充模式分支）
 * 当前版本：  1.1
 * 创建人：    郭旭东
 * 创建信息：  Created on 2026-10-21
 * 修改记录：
 * 修改人：    沈鑫
 *   -  2026-10-27：新增第 3 步身份勾选回显：platformIdentities（certified=1/status=2）经
 *                  mapPlatformIdentitiesToSelectedIdentities 映射为 EnterpriseIdentityType
 */
import { isPreviewableFileUrl, resolveOssPreviewUrl } from '@/utils/accountVerification/fileUpload';
import type { EnterpriseFoundationInfoForm, EnterpriseIdentityType } from '@/api/accountVerification/enterpriseFormTypes';
import { resolvePlatformIdentityType } from '@/api/userCenter/myIdentity/types';
import type { PlatformIdentityVO } from '@/api/userCenter/myIdentity/types';

/** GET /user/identity 返回的 companyApply（字段较多，用 Record 承载） */
export type CompanyApplyRecord = Record<string, unknown>;

/** 回显结果：向导表单 + 提交时才需要的旁路字段 */
export interface CompanySupplyEchoResult {
  foundationInfo: EnterpriseFoundationInfoForm;
  /** 申请主表 apply_id（companyApply.applyId，用于 query 缺失时兜底） */
  applyId?: string | number;
}

/**
 * 营业期限长期标记回显：兼容 '1' / 1 / true；
 * 未显式标记时按「有起始且无截止/截止为 9999 或含『长期』」识别为长期
 */
const resolveBusinessTermLongTermFlag = (apply: {
  businessTermLongTerm?: unknown;
  businessTermStart?: unknown;
  businessTermEnd?: unknown;
}): '1' | '0' => {
  const flag = apply.businessTermLongTerm;
  if (flag === '1' || flag === 1 || flag === true || String(flag) === '1') {
    return '1';
  }
  const start = String(apply.businessTermStart ?? '').trim();
  const end = String(apply.businessTermEnd ?? '').trim();
  if (start && (!end || end.startsWith('9999') || end.includes('长期'))) {
    return '1';
  }
  return '0';
};

/** 能预览则回填原值，否则置空（显示上传口，避免裂图） */
const toUploadValue = async (value?: unknown): Promise<string> => {
  const raw = value == null ? '' : String(value);
  if (!raw) {
    return '';
  }
  const url = isPreviewableFileUrl(raw) ? raw : await resolveOssPreviewUrl(raw).catch(() => '');
  if (!url) {
    return '';
  }
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(raw);
    img.onerror = () => resolve('');
    img.src = url;
  });
};

const toText = (value: unknown): string => (value == null ? '' : String(value));

const toDateText = (value: unknown): string => (value ? String(value).slice(0, 10) : '');

/**
 * GET /user/identity.platformIdentities 的 identityType → 向导第 3 步勾选身份（两侧枚举不同，需映射）
 * | platformIdentities.identityType | EnterpriseIdentityType | 卡片文案     |
 * |---------------------------------|------------------------|--------------|
 * | consumer                        | user                   | 我是使用方   |
 * | provider                        | provider               | 我是提供方   |
 * | service                         | service_provider       | 我是数据服务商 |
 */
const PLATFORM_IDENTITY_TO_WIZARD_MAP: Record<string, EnterpriseIdentityType> = {
  consumer: 'user',
  provider: 'provider',
  service: 'service_provider'
};

/** 第 3 步身份卡片展示顺序（与 identityVerificationStep.identityOptions 一致，保证回显勾选顺序稳定） */
const WIZARD_IDENTITY_ORDER: EnterpriseIdentityType[] = ['user', 'provider', 'service_provider'];

/**
 * 平台身份是否已存在：certified=1 已开通，或 status=2 申请中
 * 两者都说明用户此前已选过该身份，补充模式需要回显勾选；其余视为未选
 */
const isExistingPlatformIdentity = (item: PlatformIdentityVO): boolean => {
  if (String(item?.certified ?? '') === '1') {
    return true;
  }
  return String(item?.status ?? '') === '2';
};

/**
 * platformIdentities → 向导第 3 步 selectedIdentities（已去重并按卡片顺序排列）
 * identityType 缺失时由 resolvePlatformIdentityType 用 identityName 兜底识别
 * @param platformIdentities GET /user/identity 返回的交易平台身份列表
 */
export const mapPlatformIdentitiesToSelectedIdentities = (platformIdentities?: PlatformIdentityVO[] | null): EnterpriseIdentityType[] => {
  const list = Array.isArray(platformIdentities) ? platformIdentities : [];
  const hit = new Set<EnterpriseIdentityType>();

  list.forEach((item) => {
    if (!isExistingPlatformIdentity(item)) {
      return;
    }
    const wizardType = PLATFORM_IDENTITY_TO_WIZARD_MAP[resolvePlatformIdentityType(item)];
    if (wizardType) {
      hit.add(wizardType);
    }
  });

  return WIZARD_IDENTITY_ORDER.filter((type) => hit.has(type));
};

/**
 * companyApply → 向导第 2 步表单（回显）
 *
 * | companyApply           | EnterpriseFoundationInfoForm |
 * |------------------------|------------------------------|
 * | businessLicenseUrl     | businessLicenseFile          |
 * | registeredAddress      | address                      |
 * | establishDate          | establishmentDate            |
 * | industryTypeSmall||末级 | industryType（级联末级）      |
 * | legalRepName/CertNo/...| legalPersonName/IdNo/...      |
 * | legalRepAuthMethod     | verifyMethod                 |
 *
 * @param companyApply GET /user/identity 返回的企业申请信息
 */
export const mapCompanyApplyToFoundationInfo = async (companyApply: CompanyApplyRecord): Promise<CompanySupplyEchoResult> => {
  const apply = companyApply || {};
  const longTerm = resolveBusinessTermLongTermFlag(apply);

  const [license, idFront, idBack] = await Promise.all([
    toUploadValue(apply.businessLicenseUrl),
    toUploadValue(apply.legalRepCertFrontUrl),
    toUploadValue(apply.legalRepCertBackUrl)
  ]);

  const foundationInfo: EnterpriseFoundationInfoForm = {
    businessLicenseFile: license,
    // companyApply 无 logo 字段（仅展示用 logoFileUrl），补充模式不回显
    logo: '',
    orgName: toText(apply.orgName),
    creditCode: toText(apply.creditCode),
    orgType: toText(apply.orgType),
    businessTermStart: toDateText(apply.businessTermStart),
    businessTermEnd: longTerm === '1' ? '' : toDateText(apply.businessTermEnd),
    businessTermLongTerm: longTerm,
    businessScope: toText(apply.businessScope),
    address: toText(apply.registeredAddress),
    registeredCapital: toText(apply.registeredCapital),
    establishmentDate: toDateText(apply.establishDate),
    industryType: toText(apply.industryTypeSmall || apply.industryType) || undefined,
    idFrontFile: idFront,
    idBackFile: idBack,
    legalPersonName: toText(apply.legalRepName),
    legalPersonIdNo: toText(apply.legalRepCertNo),
    legalPersonPhone: toText(apply.legalRepPhone),
    legalPersonEmail: toText(apply.legalRepEmail),
    verifyMethod: toText(apply.legalRepAuthMethod),
    legalRepAuthLevel: toText(apply.legalRepAuthLevel),
    companyText: toText(apply.companyText)
  };

  return {
    foundationInfo,
    applyId: (apply.applyId ?? undefined) as string | number | undefined
  };
};
