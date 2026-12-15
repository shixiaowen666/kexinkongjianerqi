/**
 * 标题：      businessLicenseVerify.ts
 * 功能：      营业执照唯一性校验与「主体已存在」提示弹窗
 * 说明：
 *   1. 企业基础信息步骤上传营业执照后调用校验接口
 *   2. 非唯一时弹出说明：联系管理员邮箱、下载说明文件模版
 *   3. 弹窗使用自定义 class + 动态注入样式，覆盖全局 MessageBox 固定高度
 * 使用页面：  EnterpriseEntityVerification/foundationInfoStep
 * 开发信息：   Created by 郭旭东 2026-07-01
 */
import { h } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { downloadExplanationDocumentTemplate, verifyBusinessLicenseUnique } from '@/api/accountVerification';

/** 接口未返回管理员邮箱时的默认展示邮箱 */
const DEFAULT_ADMIN_EMAIL = '1111@126.com';
/** 弹窗专用 style 标签 id，避免重复注入 */
const MESSAGE_BOX_STYLE_ID = 'duplicate-subject-message-box-style';

/** 点击「说明文件模版下载」：走 GET /accountVerification/template/download?templateType=explanation */
const handleExplanationTemplateDownload = async () => {
  try {
    await downloadExplanationDocumentTemplate();
  } catch {
    ElMessage.error('说明文件模版下载失败，请稍后重试');
  }
};

/**
 * 注入弹窗专用样式，覆盖全局 el-message-box 固定高度等限制
 * 仅注入一次（按 MESSAGE_BOX_STYLE_ID 判重）
 */
const ensureMessageBoxStyles = () => {
  if (document.getElementById(MESSAGE_BOX_STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = MESSAGE_BOX_STYLE_ID;
  style.textContent = `
    .duplicate-subject-message-box.el-message-box {
      width: 480px;
      max-width: calc(100vw - 32px);
      height: auto !important;
      padding: 24px 24px 20px;
    }
    .duplicate-subject-message-box.el-message-box .el-message-box__content {
      margin-top: 12px;
      padding: 0 0 0 39px;
    }
    .duplicate-subject-message-box.el-message-box .el-message-box__message {
      height: auto !important;
      min-height: 0;
      padding: 0;
    }
    .duplicate-subject-message-box.el-message-box .el-message-box__message p {
      padding-left: 0;
      margin: 0;
    }
    .duplicate-subject-message-box .duplicate-subject-message-box__content {
      color: #606266;
      font-size: 14px;
      line-height: 22px;
    }
    .duplicate-subject-message-box .duplicate-subject-message-box__email {
      color: #177fff;
    }
    .duplicate-subject-message-box .duplicate-subject-message-box__link-wrap {
      margin: 16px 0 0;
      text-align: center;
    }
    .duplicate-subject-message-box .duplicate-subject-message-box__link {
      color: #177fff;
      font-size: 14px;
      line-height: 22px;
      text-decoration: none;
      cursor: pointer;
    }
    .duplicate-subject-message-box .duplicate-subject-message-box__link:hover {
      color: #4096ff;
    }
    .duplicate-subject-message-box.el-message-box .el-message-box__btns {
      display: flex;
      justify-content: flex-end !important;
      align-items: center;
      gap: 16px !important;
      margin-top: 24px;
      padding-top: 0 !important;
    }
  `;
  document.head.appendChild(style);
};

/**
 * 主体已存在时的提示弹窗
 * 文案含管理员邮箱与「说明文件模版下载」链接
 * @param adminEmail 管理员接收说明文件的邮箱（默认虚拟邮箱）
 * @param options.enableTemplateDownload 是否允许模版下载；当前信用代码占用场景传 false
 * @returns ElMessageBox Promise（确认/取消）
 */
export const showDuplicateSubjectMessageBox = (
  adminEmail = DEFAULT_ADMIN_EMAIL,
  options?: { enableTemplateDownload?: boolean }
) => {
  ensureMessageBoxStyles();
  const enableTemplateDownload = options?.enableTemplateDownload !== false;

  return ElMessageBox({
    title: '提示',
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    customClass: 'duplicate-subject-message-box',
    message: h('div', { class: 'duplicate-subject-message-box__content' }, [
      h('p', { class: 'duplicate-subject-message-box__text' }, [
        '系统检测该主体已存在，如需变更/复用主体信息，请发送加盖公章的书面说明文件至管理员邮箱 ',
        h('span', { class: 'duplicate-subject-message-box__email' }, adminEmail),
        '，等待审核处理。'
      ]),
      h('p', { class: 'duplicate-subject-message-box__link-wrap' }, [
        h(
          'a',
          {
            class: 'duplicate-subject-message-box__link',
            href: 'javascript:void(0)',
            onClick: (event: Event) => {
              event.preventDefault();
              if (!enableTemplateDownload) {
                ElMessage.info('说明文件模版下载暂未开放，请稍后重试');
                return;
              }
              handleExplanationTemplateDownload();
            }
          },
          '说明文件模版下载'
        )
      ])
    ])
  });
};

/**
 * 上传营业执照后校验主体唯一性
 * 非唯一时弹出 showDuplicateSubjectMessageBox
 * @param licenseFile 已上传执照的 ossId 或文件标识字符串
 */
export const checkBusinessLicenseAfterUpload = async (licenseFile: string) => {
  if (!licenseFile) {
    return;
  }

  try {
    const result = await verifyBusinessLicenseUnique({ licenseFile });
    if (!result.unique) {
      await showDuplicateSubjectMessageBox(result.adminEmail);
    }
  } catch {
    // 校验接口异常时不阻断营业执照上传
  }
};
