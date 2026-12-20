/*
 * 标题：      CertificatePreview/types.ts
 * 功能：      CertificatePreview 组件类型定义
 * 说明：      预览弹窗 props 等 TypeScript 类型
 * 当前版本：   1.1
 * 开发信息：   Created by yaolei 2026-08-26
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-17：新增 showFooter 属性，支持隐藏弹窗底部操作栏（下载/关闭）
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
  /** 是否展示底部操作栏（下载/关闭），默认 true；证书详情预览场景可传 false 隐藏 */
  showFooter?: boolean;
}
