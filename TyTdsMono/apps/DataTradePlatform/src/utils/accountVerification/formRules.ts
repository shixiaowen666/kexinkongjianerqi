/**
 * 标题：      formRules.ts
 * 功能：      主体认证表单 Element Plus 校验规则工厂
 * 说明：
 *   1. 上传类字段（承诺函/证明文件）的通用 async-validator 规则：
 *      - 必须为有效的 UploadedDocFile
 *      - 新上传应有 ossId；历史回填仅有 url 时仍视为已上传通过
 *   2. 企业认证：统一社会信用代码、法定代表人证件号（18 位身份证）格式校验
 *   3. 个人认证：姓名禁止数字/特殊字符；邮箱禁止汉字；
 *      证件号码按字典 trade_certtype（0 公民身份证 / 1 护照 / 2 军官证）分别校验
 * 使用页面：  个人/企业各 identity / foundation 步骤表单 rules
 * 当前版本：  1.8
 * 开发信息：   Created by 郭旭东 2026-07-01
 * 修改记录：
 *   - 2026-09-02：新增统一社会信用代码、18 位身份证号码校验规则 (修改人：郭旭东)
 *   - 2026-09-09：新增姓名、邮箱校验规则（个人认证） (修改人：郭旭东)
 *   - 2026-09-14：统一社会信用代码增加 GB 32100-2015 校验码校验 (修改人：郭旭东)
 *   - 2026-09-15：个人证件号按 trade_certtype 分类型校验（身份证/护照/军官证） (修改人：郭旭东)
 *   - 2026-09-16：护照兼容「1字母+8数字」与「E+字母(不含IO)+7数字」；军官证兼容「军字第7位号」与「军+7位」 (修改人：郭旭东)
 *   - 2026-09-16：军官证新版改为「汉字+7位数字」；仍兼容旧版「军字第…号」 (修改人：郭旭东)
 *   - 2026-09-22：组织名称等字数改由输入框 maxlength 限制，移除对应失焦校验工厂方法 (修改人：郭旭东)
 */
import type { FormItemRule } from 'element-plus';
import type { UploadedDocFileValue } from '@/api/accountVerification/sharedFormTypes';
import { isUploadedDocFile } from '@/api/accountVerification/sharedFormTypes';

/**
 * 中国大陆统一社会信用代码（GB 32100-2015）字符形态
 * 18 位：数字 0-9 与大写字母（不含 I、O、Z、S、V）
 * 结构：登记管理部门代码(1) + 机构类别代码(1) + 行政区划代码(6) + 主体标识码(9) + 校验码(1)
 */
export const UNIFIED_SOCIAL_CREDIT_CODE_PATTERN =
  /^[0-9A-HJ-NPQRTUWXY]{2}\d{6}[0-9A-HJ-NPQRTUWXY]{10}$/;

/** GB 32100-2015 代码字符集（与字符值一一对应，不含 I/O/Z/S/V） */
const USCC_CODE_CHARS = '0123456789ABCDEFGHJKLMNPQRTUWXY';

/** 前 17 位加权因子（GB 32100-2015） */
const USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28] as const;

/**
 * 按 GB 32100-2015 计算第 18 位校验码字符
 * @param code17 前 17 位（须已通过字符集校验）
 */
const calcUnifiedSocialCreditCheckChar = (code17: string): string => {
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const charValue = USCC_CODE_CHARS.indexOf(code17[i]);
    if (charValue < 0) return '';
    sum += charValue * USCC_WEIGHTS[i];
  }
  const checkValue = (31 - (sum % 31)) % 31;
  return USCC_CODE_CHARS[checkValue] || '';
};

/**
 * 校验统一社会信用代码：字符形态 + 校验码
 * @param value 待校验代码（会 trim / 转大写）
 */
export const isValidUnifiedSocialCreditCode = (value?: string | null): boolean => {
  const code = String(value ?? '')
    .trim()
    .toUpperCase();
  if (!UNIFIED_SOCIAL_CREDIT_CODE_PATTERN.test(code)) return false;
  const expected = calcUnifiedSocialCreditCheckChar(code.slice(0, 17));
  return Boolean(expected) && code[17] === expected;
};

/**
 * 字典 trade_certtype 取值（与后端一致）
 * 0 公民身份证 / 1 护照 / 2 军官证
 */
export const TRADE_CERT_TYPE = {
  ID_CARD: '0',
  PASSPORT: '1',
  OFFICER: '2'
} as const;

export type TradeCertTypeValue = (typeof TRADE_CERT_TYPE)[keyof typeof TRADE_CERT_TYPE];

/**
 * 中国大陆 18 位居民身份证号码（字符形态，含出生日期段）
 */
export const MAINLAND_ID_CARD_PATTERN =
  /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[\dXx]$/;

/**
 * 中国护照号码（二选一，校验前会转大写）：
 * 1. 旧版：1 位字母 + 8 位数字（如 G12345678）
 * 2. 电子护照常见：E + 1 位字母（不含 I、O）+ 7 位数字（如 EA1234567）
 */
export const MAINLAND_PASSPORT_PATTERN_LEGACY = /^[A-Z]\d{8}$/;
export const MAINLAND_PASSPORT_PATTERN_ELECTRONIC = /^E[A-HJ-NP-Z]\d{7}$/;
/** @deprecated 请使用 isValidMainlandPassport；保留别名避免存量引用断裂 */
export const MAINLAND_PASSPORT_PATTERN = MAINLAND_PASSPORT_PATTERN_LEGACY;

/**
 * 中国人民解放军军官证号码（二选一）：
 * 1. 旧版：军字第 + 7 位数字 + 号（如 军字第1234567号）
 * 2. 新版：汉字 + 7 位数字（如 军1234567、空1234567）
 */
export const MAINLAND_OFFICER_ID_PATTERN_LEGACY = /^军字第\d{7}号$/;
/** 新版军官证：至少 1 个汉字 + 恰好 7 位数字 */
export const MAINLAND_OFFICER_ID_PATTERN_SHORT = /^[\u4e00-\u9fff]+\d{7}$/;
/** @deprecated 请使用 isValidMainlandOfficerId；保留别名避免存量引用断裂 */
export const MAINLAND_OFFICER_ID_PATTERN = MAINLAND_OFFICER_ID_PATTERN_LEGACY;

/** 各证件类型号码最大输入长度 */
export const CERT_NO_MAX_LENGTH: Record<string, number> = {
  [TRADE_CERT_TYPE.ID_CARD]: 18,
  [TRADE_CERT_TYPE.PASSPORT]: 9,
  /** 旧版「军字第…号」11 位；新版汉字前缀 + 7 位数字预留余量 */
  [TRADE_CERT_TYPE.OFFICER]: 20
};

/**
 * 护照号码是否合法（自动转大写后匹配旧版或电子护照格式）
 */
export const isValidMainlandPassport = (certNo?: string | null): boolean => {
  const no = String(certNo ?? '')
    .trim()
    .toUpperCase();
  if (!no) return false;
  return MAINLAND_PASSPORT_PATTERN_LEGACY.test(no) || MAINLAND_PASSPORT_PATTERN_ELECTRONIC.test(no);
};

/**
 * 军官证号码是否合法（旧版「军字第…号」或新版「汉字+7位数字」）
 */
export const isValidMainlandOfficerId = (certNo?: string | null): boolean => {
  const no = String(certNo ?? '').trim();
  if (!no) return false;
  return MAINLAND_OFFICER_ID_PATTERN_LEGACY.test(no) || MAINLAND_OFFICER_ID_PATTERN_SHORT.test(no);
};

/**
 * 按证件类型校验号码是否符合大陆常用格式
 * @param certType 字典 trade_certtype 的 value
 * @param certNo 证件号码
 */
export const isValidCertNoByType = (certType?: string | null, certNo?: string | null): boolean => {
  const type = String(certType ?? '').trim();
  const no = String(certNo ?? '').trim();
  if (!type || !no) return false;
  if (type === TRADE_CERT_TYPE.ID_CARD) {
    return MAINLAND_ID_CARD_PATTERN.test(no);
  }
  if (type === TRADE_CERT_TYPE.PASSPORT) {
    return isValidMainlandPassport(no);
  }
  if (type === TRADE_CERT_TYPE.OFFICER) {
    return isValidMainlandOfficerId(no);
  }
  // 未知类型：仅要求非空已在 required 规则处理，此处放行避免误杀
  return true;
};

/** 证件类型未选或号码格式错误时的提示 */
export const getCertNoFormatErrorMessage = (certType?: string | null): string => {
  const type = String(certType ?? '').trim();
  if (!type) return '请先选择证件类型';
  if (type === TRADE_CERT_TYPE.ID_CARD) return '请输入正确的18位身份证号码';
  if (type === TRADE_CERT_TYPE.PASSPORT) {
    return '请输入正确的护照号码（1位字母+8位数字，或E+字母+7位数字）';
  }
  if (type === TRADE_CERT_TYPE.OFFICER) {
    return '请输入正确的军官证号码（汉字+7位数字，或旧版军字第1234567号）';
  }
  return '请输入正确的证件号码';
};

/**
 * 个人姓名：仅中文、间隔号（·/•）、英文字母，禁止数字与特殊字符
 */
export const PERSON_REAL_NAME_PATTERN = /^[\u4e00-\u9fff·•a-zA-Z]+$/;

/** 汉字（用于邮箱等禁止中文的场景） */
export const CHINESE_CHAR_PATTERN = /[\u4e00-\u9fff]/;

/** 常规邮箱格式（可选填写时配合使用） */
export const EMAIL_FORMAT_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/**
 * 创建「已上传文档」必填校验规则
 * @param message 未上传或无效时的错误提示文案
 * @returns 可直接放入 el-form rules 的 validator 规则对象
 */
export const createUploadedDocRule = (message: string) => ({
  validator: (_rule: unknown, value: UploadedDocFileValue, callback: (error?: Error) => void) => {
    if (!isUploadedDocFile(value)) {
      callback(new Error(message));
      return;
    }
    if (value.ossId == null || value.ossId === '') {
      // 历史回填仅有 url 时仍视为已上传；新上传必须有 ossId
      if (!value.url) {
        callback(new Error(message));
        return;
      }
    }
    callback();
  }
});

/**
 * 统一社会信用代码校验规则（必填 + 字符形态 + GB 32100 校验码）
 * @returns Element Plus FormItemRule 数组
 */
export const createUnifiedSocialCreditCodeRules = (): FormItemRule[] => [
  { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
  {
    validator: (_rule, value, callback) => {
      const code = String(value ?? '').trim();
      if (!code) {
        callback();
        return;
      }
      if (!isValidUnifiedSocialCreditCode(code)) {
        callback(new Error('请输入正确的18位统一社会信用代码'));
        return;
      }
      callback();
    },
    trigger: 'blur'
  }
];

/**
 * 法定代表人/负责人证件号校验规则（必填 + 18 位身份证）
 * @returns Element Plus FormItemRule 数组
 */
export const createMainlandIdCardRules = (): FormItemRule[] => [
  { required: true, message: '请输入法定代表人或负责人证件号', trigger: 'blur' },
  {
    pattern: MAINLAND_ID_CARD_PATTERN,
    message: '请输入正确的18位身份证号码',
    trigger: 'blur'
  }
];

/**
 * 个人认证证件号码：必填 + 按证件类型（trade_certtype）格式校验
 * @param getCertType 读取当前证件类型 value 的函数
 */
export const createPersonCertNoRules = (getCertType: () => string | undefined | null): FormItemRule[] => [
  { required: true, message: '请输入证件号码', trigger: 'blur' },
  {
    validator: (_rule, value, callback) => {
      const certNo = String(value ?? '').trim();
      if (!certNo) {
        callback();
        return;
      }
      const certType = getCertType();
      if (!String(certType ?? '').trim()) {
        callback(new Error('请先选择证件类型'));
        return;
      }
      if (!isValidCertNoByType(certType, certNo)) {
        callback(new Error(getCertNoFormatErrorMessage(certType)));
        return;
      }
      callback();
    },
    trigger: 'blur'
  }
];

/**
 * 个人姓名校验：必填，禁止数字与特殊字符（允许中文、间隔号、英文字母）
 */
export const createPersonRealNameRules = (): FormItemRule[] => [
  { required: true, message: '请输入姓名', trigger: 'blur' },
  {
    pattern: PERSON_REAL_NAME_PATTERN,
    message: '姓名不允许输入数字或特殊字符',
    trigger: ['blur', 'change']
  }
];

/**
 * 电子邮箱校验：非必填；填写时禁止汉字，并校验邮箱格式
 */
export const createOptionalEmailRules = (): FormItemRule[] => [
  {
    validator: (_rule, value, callback) => {
      const email = String(value ?? '').trim();
      if (!email) {
        callback();
        return;
      }
      if (CHINESE_CHAR_PATTERN.test(email)) {
        callback(new Error('电子邮箱不允许输入汉字'));
        return;
      }
      if (!EMAIL_FORMAT_PATTERN.test(email)) {
        callback(new Error('请输入正确的邮箱'));
        return;
      }
      callback();
    },
    trigger: ['blur', 'change']
  }
];
