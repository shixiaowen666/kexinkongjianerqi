/*
 * 标题：      api/FilePreview/types.ts
 * 功能：      文件预览相关类型
 * 开发信息：   Created by 郭旭东 2026-07-15
 */

/** 预览模式 */
export type FilePreviewMode = 'pdf' | 'docx' | 'unsupported' | 'none';

/** FilePreview 组件 Props */
export interface FilePreviewProps {
  title?: string;
  showTitle?: boolean;
  showDownload?: boolean;
  fileName?: string;
  fileUrl?: string;
  ossId?: string | number;
  height?: number | string;
  minHeight?: number | string;
  background?: string;
  emptyText?: string;
  unsupportedText?: string;
  autoLoad?: boolean;
  card?: boolean;
}
