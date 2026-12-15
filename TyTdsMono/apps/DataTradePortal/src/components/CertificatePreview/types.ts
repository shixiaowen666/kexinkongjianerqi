/*
 * 标题：      CertificatePreview/types.ts
 * 功能：      CertificatePreview 组件类型定义
 * 说明：      预览弹窗 props 等 TypeScript 类型
 * 当前版本：   1.0
 * 开发信息：   Created by yaolei 2026-08-26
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
}
