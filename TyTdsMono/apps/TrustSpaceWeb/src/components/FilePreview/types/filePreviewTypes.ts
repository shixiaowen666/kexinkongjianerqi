/*
 * 标题：      FilePreview/types/filePreviewTypes.ts
 * 功能：      文件预览组件类型定义
 * 说明：      定义预览模式枚举及组件 Props 接口；支持 PDF / DOCX / 图片本地预览
 * 开发信息：   Created by 郭旭东 2026-07-15
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-07-20
 * 修改内容：      新增 image 预览模式；文件迁入 types 目录并语义化命名
 */

/**
 * 文件预览渲染模式
 * - pdf：iframe + Blob URL
 * - docx：docx-preview 本地渲染
 * - image：img + Blob URL（png/jpg/gif/webp 等）
 * - unsupported：格式暂不支持在线预览
 * - none：无可用文件
 */
export type FilePreviewMode = 'pdf' | 'docx' | 'image' | 'unsupported' | 'none';

/** 文件预览组件 Props（与 index.vue defineProps 对齐，供外部类型引用） */
export interface FilePreviewProps {
  /** 区域标题 */
  title?: string;
  /** 是否展示标题栏 */
  showTitle?: boolean;
  /** 是否展示下载按钮 */
  showDownload?: boolean;
  /** 文件名（用于判断类型与下载命名） */
  fileName?: string;
  /** 文件访问地址（可直接拉取或兜底打开） */
  fileUrl?: string;
  /** OSS ID（优先鉴权下载） */
  ossId?: string | number;
  /** 预览区域高度（iframe / 图片容器） */
  height?: number | string;
  /** 预览区域最小高度 */
  minHeight?: number | string;
  /** 预览背景色 */
  background?: string;
  /** 空态文案 */
  emptyText?: string;
  /** 不支持预览时的文案 */
  unsupportedText?: string;
  /** 是否自动加载预览 */
  autoLoad?: boolean;
  /** 是否使用卡片外壳（白底圆角 padding） */
  card?: boolean;
}
