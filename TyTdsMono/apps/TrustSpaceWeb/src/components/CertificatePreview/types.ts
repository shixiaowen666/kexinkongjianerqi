/*
 * 标题：      CertificatePreview/types.ts
 * 功能：      CertificatePreview 组件类型定义
 * 说明：      预览弹窗 props 等 TypeScript 类型
 * 当前版本：   1.1
 * 开发信息：   Created by yaolei 2026-08-26
 * 修改记录：
 *   - 2026-09-24：新增 showDownload，业务侧可按需隐藏底部下载按钮（修改人：郭旭东）
 */

export interface CertificatePreviewProps {
  /** 弹窗显隐 */
  modelValue?: boolean;
  /** PDF 文件完整线上地址 */
  fileUrl?: string;
  /** OSS 文件 ID（优先鉴权下载） */
  ossId?: string | number;
  /** 文件名（兼容旧用法） */
  fileName?: string;
  /**
   * 弹窗底部是否显示下载按钮
   * 默认 true；传 false 仅隐藏下载，不影响预览与关闭
   */
  showDownload?: boolean;
}
