/**
 * 标题：      reAuthVerification.ts
 * 功能：      撤销/驳回后重新认证：路径解析、申请数据 → 表单映射、OSS 文件补全
 * 说明：
 *   1. 个人：personApply → IndividualVerificationForm（承诺函按 ossId/url 兼容回填，再 listByIds 补全）
 *   2. 企业：companyApply → EnterpriseVerificationForm
 *      - 图片/基础字段：兼容多别名与 number 型 ossId
 *      - 身份证明文件：写入 ossId 或直链 url，再由 enrich* 调 listByIds 补 name/url
 *   3. 根据 consumerSkip/providerSkip/serviceSkip 还原 selectedIdentities
 *   4. 按 subjectCategory 决定跳转个人或企业向导
 * 使用页面：  verificationDraftStorage、approvalStatus 重新认证入口
 * 开发信息：   Created by 郭旭东 2026-07-06
 * 修改记录：   2026-08-07 改为还原勾选身份，移除步骤条暂不认证映射
 */
import type { PersonAuthApplyDetailVO, PersonAuthApplyMineVO } from '@/api/accountVerification/types';
import { ENTERPRISE_VERIFICATION_PATH, INDIVIDUAL_VERIFICATION_PATH } from '@/store/modules/subjectIdentity';
import type { EnterpriseIdentityType, EnterpriseVerificationForm } from '@/api/accountVerification/enterpriseFormTypes';
import { createEnterpriseVerificationForm } from '@/api/accountVerification/enterpriseFormTypes';
import type { IndividualVerificationForm } from '@/api/accountVerification/individualFormTypes';
import { createIndividualVerificationForm } from '@/api/accountVerification/individualFormTypes';
import { isPreviewableFileUrl, resolveUploadedDocFilesByOssIds } from '@/utils/accountVerification/fileUpload';
import { isUploadedDocFile, type UploadedDocFileValue } from '@/api/accountVerification/sharedFormTypes';

/**
 * 后端 businessIdentity → 表单 registeredBusinessIdentity
 * 兼容历史 consumer 与现用 user
 */
const BUSINESS_IDENTITY_MAP: Record<string, string> = {
  consumer: 'user',
  user: 'user',
  provider: 'provider',
  service_provider: 'service_provider'
};

/**
 * 截取日期字符串前 10 位为 YYYY-MM-DD
 * 接口常返回带时间的 ISO/日期时间串，日期控件只需要日期部分
 */
const formatDateValue = (value?: string | null): string => {
  if (!value) {
    return '';
  }
  return String(value).slice(0, 10);
};

/**
 * 解析证件是否长期有效
 * 兼容 certValidLongTerm 为 '1'/1，以及结束日为空或 9999 哨兵
 */
const resolveCertValidLongTermFlag = (apply: {
  certValidLongTerm?: string | number | boolean | null;
  certValidStart?: string | null;
  certValidEnd?: string | null;
}): '1' | '0' => {
  const flag = apply.certValidLongTerm;
  if (flag === '1' || flag === 1 || flag === true || String(flag) === '1') {
    return '1';
  }

  const start = formatDateValue(apply.certValidStart);
  const end = formatDateValue(apply.certValidEnd);
  if (start && (!end || end.startsWith('9999') || end.includes('长期'))) {
    return '1';
  }

  return '0';
};

/**
 * 从文件 URL 路径中提取文件名（去掉 query）
 * 用于承诺函组件根据扩展名识别 pdf 等类型
 */
const fileNameFromUrl = (url: string, fallback: string): string => {
  const segment = url.split('?')[0].split('/').pop();
  return segment ? decodeURIComponent(segment) : fallback;
};

/** 判断后端 skip 字段是否为「已跳过」（兼容字符串 '1' 与数字 1） */
const isSkipFlag = (value: unknown): boolean => value === '1' || value === 1;

/**
 * 解析推荐人字段为用户 ID 字符串数组（与下拉选项 userId: string 对齐）
 * 兼容：逗号分隔字符串、单个 number/string、数组
 */
const parseReferrerUserIds = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return [String(value)];
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

/**
 * 根据 companyApply 的 skip 字段还原企业认证勾选身份
 * Skip=0（或未标记为跳过）表示该身份已认证，应勾选并回填材料
 * @returns 已认证的身份列表
 */
export const mapCompanyApplySelectedIdentities = (apply: Record<string, unknown>): EnterpriseIdentityType[] => {
  const selected: EnterpriseIdentityType[] = [];
  if (!isSkipFlag(apply.consumerSkip)) {
    selected.push('user');
  }
  if (!isSkipFlag(apply.providerSkip)) {
    selected.push('provider');
  }
  if (!isSkipFlag(apply.serviceSkip)) {
    selected.push('service_provider');
  }
  return selected;
};

/**
 * 从 apply 对象按候选 key 取首个可用标量
 * 兼容 string / number，避免 number 型 ossId 被当成无效值跳过
 */
const pickString = (apply: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = apply[key];
    if (value == null || value === '') {
      continue;
    }
    if (typeof value === 'string') {
      return value;
    }
    if (typeof value === 'number' && !Number.isNaN(value)) {
      return String(value);
    }
  }
  return '';
};

/**
 * 取文件字段值，兼容多种后端形态：
 * - 直接存 url / ossId（string 或 number）
 * - 对象：{ ossId, url, fileName, originalName, ... }
 * - 候选 key 含 *Url / *OssId / *File 等别名
 * 优先返回 ossId，其次 url
 */
const pickFileValue = (apply: Record<string, unknown>, keys: string[]): { value: string; fileName?: string } => {
  for (const key of keys) {
    const raw = apply[key];
    if (raw == null || raw === '') {
      continue;
    }
    if (typeof raw === 'string' || typeof raw === 'number') {
      return { value: String(raw) };
    }
    if (typeof raw === 'object') {
      const obj = raw as Record<string, unknown>;
      const ossId = obj.ossId ?? obj.fileUrlOssId ?? obj.fileId;
      const url = obj.url ?? obj.fileUrl;
      const fileName =
        (typeof obj.originalName === 'string' && obj.originalName) ||
        (typeof obj.fileName === 'string' && obj.fileName) ||
        (typeof obj.name === 'string' && obj.name) ||
        undefined;

      if (ossId != null && ossId !== '') {
        return { value: String(ossId), fileName };
      }
      if (typeof url === 'string' && url) {
        return { value: url, fileName };
      }
    }
  }
  return { value: '' };
};

/**
 * 将接口文件字段写入表单 UploadedDocFileValue
 * - http(s)/data/blob 直链：写入 url（无 ossId）
 * - 其余按 ossId 处理，name 先用兜底文案，后续 enrich 用 listByIds 补全
 */
const assignDocFile = (apply: Record<string, unknown>, keys: string[], assign: (file: UploadedDocFileValue) => void, fallbackName: string) => {
  const { value, fileName } = pickFileValue(apply, keys);
  if (!value) {
    return;
  }

  if (isPreviewableFileUrl(value)) {
    const nameFromUrl = fileNameFromUrl(value, fallbackName);
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(nameFromUrl);
    assign({
      name: fileName || (hasExtension ? nameFromUrl : fallbackName),
      url: value,
      ossId: undefined
    });
    return;
  }

  assign({
    name: fileName || fallbackName,
    url: '',
    ossId: value
  });
};

/** 单个文件槽：读写表单字段 + listByIds 失败时的展示名兜底 */
type DocSlot = {
  getValue: () => UploadedDocFileValue;
  setValue: (value: UploadedDocFileValue) => void;
  fallbackName: string;
};

/**
 * 按 ossId 批量调 listByIds 回填 name、url
 * 已是直链 url、无 ossId 的槽位跳过
 */
const enrichDocSlotsFromOss = async (slots: DocSlot[]): Promise<void> => {
  const pending = slots
    .map((slot) => {
      const current = slot.getValue();
      if (!isUploadedDocFile(current) || current.ossId == null || current.ossId === '') {
        return null;
      }
      return {
        ossId: String(current.ossId),
        fallbackName: slot.fallbackName,
        setValue: slot.setValue
      };
    })
    .filter((item): item is { ossId: string; fallbackName: string; setValue: (value: UploadedDocFileValue) => void } => Boolean(item));

  if (!pending.length) {
    return;
  }

  const resolvedMap = await resolveUploadedDocFilesByOssIds(pending.map((item) => ({ ossId: item.ossId, fallbackName: item.fallbackName })));

  pending.forEach((item) => {
    const file = resolvedMap.get(item.ossId);
    if (file) {
      item.setValue(file);
    }
  });
};

/**
 * 个人使用方承诺函：按 ossId 补全 name、url
 */
export const enrichIndividualIdentityDocFilesFromOss = async (form: IndividualVerificationForm): Promise<void> => {
  await enrichDocSlotsFromOss([
    {
      getValue: () => form.userVerification.tradeCommitmentUrl,
      setValue: (value) => {
        form.userVerification.tradeCommitmentUrl = value;
      },
      fallbackName: '数据交易承诺函-使用方.pdf'
    },
    {
      getValue: () => form.userVerification.securityCommitmentUrl,
      setValue: (value) => {
        form.userVerification.securityCommitmentUrl = value;
      },
      fallbackName: '数据安全承诺书-使用方.pdf'
    },
    {
      getValue: () => form.userVerification.otherFile,
      setValue: (value) => {
        form.userVerification.otherFile = value;
      },
      fallbackName: '其他文件.pdf'
    }
  ]);
};

/**
 * 企业使用方/提供方/服务商文件槽位：按 ossId 批量调 listByIds 回填 name、url
 */
export const enrichEnterpriseIdentityDocFilesFromOss = async (form: EnterpriseVerificationForm): Promise<void> => {
  await enrichDocSlotsFromOss([
    {
      getValue: () => form.userVerification.tradeCommitmentUrl,
      setValue: (value) => {
        form.userVerification.tradeCommitmentUrl = value;
      },
      fallbackName: '数据交易承诺函-使用方.pdf'
    },
    {
      getValue: () => form.userVerification.securityCommitmentUrl,
      setValue: (value) => {
        form.userVerification.securityCommitmentUrl = value;
      },
      fallbackName: '数据安全承诺书-使用方.pdf'
    },
    {
      getValue: () => form.userVerification.otherFile,
      setValue: (value) => {
        form.userVerification.otherFile = value;
      },
      fallbackName: '其他文件.pdf'
    },
    {
      getValue: () => form.providerVerification.tradeCommitmentUrl,
      setValue: (value) => {
        form.providerVerification.tradeCommitmentUrl = value;
      },
      fallbackName: '数据交易承诺函-提供方.pdf'
    },
    {
      getValue: () => form.providerVerification.securityCommitmentUrl,
      setValue: (value) => {
        form.providerVerification.securityCommitmentUrl = value;
      },
      fallbackName: '数据安全承诺书-提供方.pdf'
    },
    {
      getValue: () => form.providerVerification.otherFile,
      setValue: (value) => {
        form.providerVerification.otherFile = value;
      },
      fallbackName: '其他文件.pdf'
    },
    {
      getValue: () => form.serviceProviderVerification.capabilityProofFile,
      setValue: (value) => {
        form.serviceProviderVerification.capabilityProofFile = value;
      },
      fallbackName: '数据服务能力证明文件.pdf'
    },
    {
      getValue: () => form.serviceProviderVerification.creditProofFile,
      setValue: (value) => {
        form.serviceProviderVerification.creditProofFile = value;
      },
      fallbackName: '信用证明文件.pdf'
    },
    {
      getValue: () => form.serviceProviderVerification.otherFile,
      setValue: (value) => {
        form.serviceProviderVerification.otherFile = value;
      },
      fallbackName: '其他文件.pdf'
    }
  ]);
};

/**
 * 将 personApply 映射为个人认证表单（驳回/撤销后重新认证回显）
 * 承诺函支持 url / ossId / 对象及别名字段；有 ossId 时需再调 enrichIndividualIdentityDocFilesFromOss
 * @param apply 个人申请详情 VO
 */
export const mapPersonApplyToIndividualForm = (apply: PersonAuthApplyDetailVO): IndividualVerificationForm => {
  const form = createIndividualVerificationForm();
  const raw = apply as unknown as Record<string, unknown>;

  form.basicInfo.businessIdentity = 'personal';
  form.basicInfo.referrerUserId = parseReferrerUserIds(apply.referrerUserId);

  form.foundationInfo.certType = apply.certType ?? '';
  form.foundationInfo.certFrontUrl = apply.certFrontUrl ?? '';
  form.foundationInfo.certBackUrl = apply.certBackUrl ?? '';
  form.foundationInfo.realName = apply.realName ?? '';
  form.foundationInfo.certNo = apply.certNo ?? '';
  form.foundationInfo.phonenumber = apply.phonenumber ?? '';
  form.foundationInfo.certValidStart = formatDateValue(apply.certValidStart);
  form.foundationInfo.certValidEnd = formatDateValue(apply.certValidEnd);
  // 长期标记：兼容 '1' / 1；或有起始日且无结束日 / 结束日为 9999 哨兵
  // 不清空 certValidEnd，取消勾选「长期」后仍可回显到期日
  form.foundationInfo.certValidLongTerm = resolveCertValidLongTermFlag(apply);
  form.foundationInfo.contactAddress = apply.contactAddress ?? '';
  form.foundationInfo.email = apply.email ?? '';
  form.foundationInfo.authMethod = apply.authMethod ?? '';

  form.userVerification.registeredBusinessIdentity = BUSINESS_IDENTITY_MAP[apply.businessIdentity ?? ''] ?? 'user';
  assignDocFile(
    raw,
    ['tradeCommitmentUrl', 'tradeCommitmentOssId', 'tradeCommitmentFile'],
    (file) => {
      form.userVerification.tradeCommitmentUrl = file;
    },
    '数据交易承诺函-使用方.pdf'
  );
  assignDocFile(
    raw,
    ['securityCommitmentUrl', 'securityCommitmentOssId', 'securityCommitmentFile'],
    (file) => {
      form.userVerification.securityCommitmentUrl = file;
    },
    '数据安全承诺书-使用方.pdf'
  );
  assignDocFile(
    raw,
    ['consumerOtherUrl', 'consumerOtherOssId', 'consumerOtherFile'],
    (file) => {
      form.userVerification.otherFile = file;
    },
    '其他文件.pdf'
  );

  return form;
};

/**
 * 将 companyApply 映射为企业认证表单
 * - 基础信息：多 key 别名兼容
 * - 证照图片：ossId/url 字符串写入对应字段
 * - 身份文件：ossId 或直链 url，有 ossId 时需再调 enrichEnterpriseIdentityDocFilesFromOss
 *
 * @param apply session 或接口中的企业申请原始对象
 */
export const mapCompanyApplyToEnterpriseForm = (apply: Record<string, unknown>): EnterpriseVerificationForm => {
  const form = createEnterpriseVerificationForm();
  form.basicInfo.referrerUserId = parseReferrerUserIds(apply.referrerUserId);

  /** 表单字段 ← 后端可能使用的多个别名 */
  const foundationFieldMap: Array<[keyof EnterpriseVerificationForm['foundationInfo'], string[]]> = [
    ['orgName', ['orgName', 'companyName']],
    ['creditCode', ['creditCode']],
    ['orgType', ['orgType']],
    ['businessScope', ['businessScope']],
    ['address', ['registeredAddress', 'address']],
    ['registeredCapital', ['registeredCapital']],
    ['establishmentDate', ['establishDate', 'establishmentDate']],
    ['legalPersonName', ['legalRepName', 'legalPersonName', 'realName']],
    ['legalPersonIdNo', ['legalRepCertNo', 'legalPersonIdNo', 'certNo']],
    ['legalPersonPhone', ['legalRepPhone', 'legalPersonPhone', 'phonenumber']],
    ['legalPersonEmail', ['legalRepEmail', 'legalPersonEmail', 'email']],
    ['verifyMethod', ['legalRepAuthMethod', 'authMethod', 'verifyMethod']],
    ['companyText', ['companyText', 'companyIntro', 'companyDesc', 'companyProfile']]
  ];

  foundationFieldMap.forEach(([targetKey, sourceKeys]) => {
    const value = pickString(apply, sourceKeys);
    if (value) {
      (form.foundationInfo[targetKey] as string) = value;
    }
  });

  // 行业类型：优先末级 code，兼容历史 industryTypeSmall
  const industryTypeRaw = apply.industryTypeSmall ?? apply.industryType;
  if (typeof industryTypeRaw === 'string' && industryTypeRaw) {
    form.foundationInfo.industryType = industryTypeRaw;
  } else if (typeof industryTypeRaw === 'number' && !Number.isNaN(industryTypeRaw)) {
    form.foundationInfo.industryType = String(industryTypeRaw);
  }

  const authLevel = pickString(apply, ['legalRepAuthLevel']);
  if (authLevel) {
    form.foundationInfo.legalRepAuthLevel = authLevel;
  }

  if (typeof apply.businessTermStart === 'string' && apply.businessTermStart) {
    form.foundationInfo.businessTermStart = formatDateValue(apply.businessTermStart);
  }
  if (typeof apply.businessTermEnd === 'string' && apply.businessTermEnd) {
    form.foundationInfo.businessTermEnd = formatDateValue(apply.businessTermEnd);
  }
  const businessTermLongRaw = (apply as { businessTermLongTerm?: string | number | boolean }).businessTermLongTerm;
  const businessTermEndRaw = typeof apply.businessTermEnd === 'string' ? apply.businessTermEnd : '';
  const isBusinessTermLong =
    businessTermLongRaw === true ||
    businessTermLongRaw === '1' ||
    businessTermLongRaw === 1 ||
    (Boolean(apply.businessTermStart) && (!businessTermEndRaw || businessTermEndRaw.startsWith('9999') || businessTermEndRaw.includes('长期')));
  form.foundationInfo.businessTermLongTerm = isBusinessTermLong ? '1' : '0';
  if (isBusinessTermLong) {
    form.foundationInfo.businessTermEnd = '';
  }

  const pickImageValue = (keys: string[]): string => pickFileValue(apply, keys).value;

  const license = pickImageValue(['businessLicenseUrl', 'businessLicenseFile', 'businessLicenseOssId']);
  if (license) {
    form.foundationInfo.businessLicenseFile = license;
  }
  const logo = pickImageValue(['logo', 'logoUrl', 'logoOssId', 'logoFile']);
  if (logo) {
    form.foundationInfo.logo = logo;
  }
  const idFront = pickImageValue(['legalRepCertFrontUrl', 'certFrontUrl', 'idFrontFile', 'legalRepCertFrontOssId']);
  if (idFront) {
    form.foundationInfo.idFrontFile = idFront;
  }
  const idBack = pickImageValue(['legalRepCertBackUrl', 'certBackUrl', 'idBackFile', 'legalRepCertBackOssId']);
  if (idBack) {
    form.foundationInfo.idBackFile = idBack;
  }

  form.userVerification.registeredBusinessIdentity = 'user';
  assignDocFile(
    apply,
    ['consumerTradeUrl', 'consumerTradeOssId', 'consumerTradeFile'],
    (file) => {
      form.userVerification.tradeCommitmentUrl = file;
    },
    '数据交易承诺函-使用方.pdf'
  );
  assignDocFile(
    apply,
    ['consumerSecurityUrl', 'consumerSecurityOssId', 'consumerSecurityFile'],
    (file) => {
      form.userVerification.securityCommitmentUrl = file;
    },
    '数据安全承诺书-使用方.pdf'
  );
  assignDocFile(
    apply,
    ['consumerOtherUrl', 'consumerOtherOssId', 'consumerOtherFile'],
    (file) => {
      form.userVerification.otherFile = file;
    },
    '其他文件.pdf'
  );

  form.providerVerification.registeredBusinessIdentity = 'provider';
  assignDocFile(
    apply,
    ['providerTradeUrl', 'providerTradeOssId', 'providerTradeFile'],
    (file) => {
      form.providerVerification.tradeCommitmentUrl = file;
    },
    '数据交易承诺函-提供方.pdf'
  );
  assignDocFile(
    apply,
    ['providerSecurityUrl', 'providerSecurityOssId', 'providerSecurityFile'],
    (file) => {
      form.providerVerification.securityCommitmentUrl = file;
    },
    '数据安全承诺书-提供方.pdf'
  );
  assignDocFile(
    apply,
    ['providerOtherUrl', 'providerOtherOssId', 'providerOtherFile'],
    (file) => {
      form.providerVerification.otherFile = file;
    },
    '其他文件.pdf'
  );

  form.serviceProviderVerification.registeredBusinessIdentity = 'service_provider';
  const dtServiceType = pickString(apply, ['dtServiceType']);
  if (dtServiceType) {
    // 后端为逗号拼接字符串，回填为多选数组
    form.serviceProviderVerification.dtServiceType = dtServiceType
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  assignDocFile(
    apply,
    ['serviceCapabilityUrl', 'serviceCapabilityOssId', 'serviceCapabilityFile'],
    (file) => {
      form.serviceProviderVerification.capabilityProofFile = file;
    },
    '数据服务能力证明文件.pdf'
  );
  assignDocFile(
    apply,
    ['serviceCreditUrl', 'serviceCreditOssId', 'serviceCreditFile'],
    (file) => {
      form.serviceProviderVerification.creditProofFile = file;
    },
    '信用证明文件.pdf'
  );
  assignDocFile(
    apply,
    ['serviceOtherUrl', 'serviceOtherOssId', 'serviceOtherFile'],
    (file) => {
      form.serviceProviderVerification.otherFile = file;
    },
    '其他文件.pdf'
  );

  form.selectedIdentities = mapCompanyApplySelectedIdentities(apply);

  return form;
};

/** subjectCategory 是否为企业（兼容 1 / company / enterprise） */
const isEnterpriseSubjectCategory = (value: unknown): boolean => {
  const category = String(value ?? '');
  return category === '1' || category === 'company' || category === 'enterprise';
};

/**
 * 根据 subjectCategory 解析重新认证目标页路径
 * @returns 企业向导路径或个人向导路径
 */
export const resolveReAuthVerificationPath = (data: PersonAuthApplyMineVO): string => {
  return isEnterpriseSubjectCategory(data.subjectCategory) ? ENTERPRISE_VERIFICATION_PATH : INDIVIDUAL_VERIFICATION_PATH;
};

/**
 * 是否具备重新认证所需数据（有申请单且对应 apply 详情存在）
 * @param data mine 接口数据
 */
export const canReAuthenticate = (data?: PersonAuthApplyMineVO | null): boolean => {
  if (!data?.hasApply) {
    return false;
  }
  if (isEnterpriseSubjectCategory(data.subjectCategory)) {
    return Boolean(data.companyApply);
  }
  return Boolean(data.personApply);
};
