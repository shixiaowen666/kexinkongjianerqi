/**
 * 标题：      creditCodeVerify.ts
 * 功能：      主体标识码 / 证件号码是否可添加远程校验
 * 说明：
 *   - 企业认证：统一社会信用代码失焦且本地格式校验通过后调用 ensureCreditCodeCanProceed
 *     → GET /user/checkCreditCode
 *   - 个人认证：证件号码失焦且本地格式校验通过后调用 ensureCertNoCanProceed
 *     → GET /user/checkCertNo
 *   - data=false 表示已被占用，弹出同一套 ElMessageBox
 * 开发信息：   Created by 郭旭东 2026-09-04
 * 修改记录：
 *   - 2026-09-10：个人/企业均改为失焦触发远程校验 (修改人：郭旭东)
 *   - 2026-09-23：个人证件号改为调用 checkCertNo，与企业信用代码接口拆分 (修改人：郭旭东)
 */
import { ElMessage } from 'element-plus';
import { checkCertNoAvailable, checkCreditCodeAvailable } from '@/api/accountVerification';
import { showDuplicateSubjectMessageBox } from '@/utils/accountVerification/businessLicenseVerify';

/** 主体已存在提示使用的虚拟管理员邮箱 */
const VIRTUAL_ADMIN_EMAIL = '1111@126.com';

export type SubjectCodeVerifyOptions = {
  /** 空值提示 */
  emptyMessage?: string;
  /** 接口异常兜底提示 */
  errorMessage?: string;
  /** 远程占用校验（默认企业信用代码接口） */
  checkAvailable?: (code: string) => Promise<boolean>;
};

/**
 * 校验主体标识码 / 证件号是否可添加
 * @returns true 可继续；false 已占用或接口失败
 */
export const ensureSubjectCodeCanProceed = async (
  subjectCode: string,
  options: SubjectCodeVerifyOptions = {}
): Promise<boolean> => {
  const {
    emptyMessage = '请输入统一社会信用代码',
    errorMessage = '统一社会信用代码校验失败，请稍后重试',
    checkAvailable = checkCreditCodeAvailable
  } = options;
  const code = String(subjectCode || '').trim();
  if (!code) {
    ElMessage.warning(emptyMessage);
    return false;
  }

  try {
    const available = await checkAvailable(code);
    // data=false：标识码已被占用
    if (!available) {
      try {
        await showDuplicateSubjectMessageBox(VIRTUAL_ADMIN_EMAIL, { enableTemplateDownload: false });
      } catch {
        // 用户点取消也会 reject，统一视为不可继续
      }
      return false;
    }
    return true;
  } catch (error: any) {
    // 业务错误已由 request 拦截器提示；此处仅阻断
    if (!error?.message || error === 'error') {
      ElMessage.error(errorMessage);
    }
    return false;
  }
};

/**
 * 校验统一社会信用代码是否可添加（企业认证信用代码失焦）
 * @returns true 可继续填写；false 已占用或接口失败
 */
export const ensureCreditCodeCanProceed = async (creditCode: string): Promise<boolean> => {
  return ensureSubjectCodeCanProceed(creditCode, {
    emptyMessage: '请输入统一社会信用代码',
    errorMessage: '统一社会信用代码校验失败，请稍后重试',
    checkAvailable: checkCreditCodeAvailable
  });
};

/**
 * 校验个人证件号码是否可添加（个人认证证件号失焦）
 * @returns true 可继续填写；false 已占用或接口失败
 */
export const ensureCertNoCanProceed = async (certNo: string): Promise<boolean> => {
  return ensureSubjectCodeCanProceed(certNo, {
    emptyMessage: '请输入证件号码',
    errorMessage: '证件号码校验失败，请稍后重试',
    checkAvailable: checkCertNoAvailable
  });
};
