/*
 * 标题：      FilePreview/utils/filePreviewHelper.ts
 * 功能：      文件预览工具方法
 * 说明：      根据文件名 / URL 识别预览类型、图片 MIME，以及 CSS 尺寸规范化
 * 开发信息：   Created by 郭旭东 2026-07-15
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-07-20
 * 修改内容：      支持图片格式识别；文件迁入 utils 目录并语义化命名
 */

import type { FilePreviewMode } from '../types/filePreviewTypes';

/** 可在线预览的图片扩展名 */
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|bmp|svg)(\b|$|\?)/i;

/**
 * 根据文件名与 URL 推断预览模式
 * @param fileName 原始文件名（优先用于类型判断）
 * @param fileUrl 文件访问地址（兜底从路径后缀判断）
 */
export const resolveFilePreviewMode = (fileName = '', fileUrl = ''): FilePreviewMode => {
  if (!fileName && !fileUrl) {
    return 'none';
  }

  const name = `${fileName} ${fileUrl}`.toLowerCase();
  if (name.includes('.pdf')) {
    return 'pdf';
  }
  if (IMAGE_EXT_RE.test(name)) {
    return 'image';
  }
  if (name.includes('.docx')) {
    return 'docx';
  }
  // 老版 .doc 暂不支持本地预览
  if (/\.doc(\b|$|\?)/i.test(name) && !name.includes('.docx')) {
    return 'unsupported';
  }
  if (name.includes('.doc')) {
    return 'docx';
  }
  return 'unsupported';
};

/**
 * 根据文件名 / URL 推断图片 MIME，供 Blob 构造使用
 * @returns 默认回落为 image/png
 */
export const resolveImageMimeType = (fileName = '', fileUrl = ''): string => {
  const name = `${fileName} ${fileUrl}`.toLowerCase();
  if (name.includes('.png')) return 'image/png';
  if (name.includes('.jpg') || name.includes('.jpeg')) return 'image/jpeg';
  if (name.includes('.gif')) return 'image/gif';
  if (name.includes('.webp')) return 'image/webp';
  if (name.includes('.bmp')) return 'image/bmp';
  if (name.includes('.svg')) return 'image/svg+xml';
  return 'image/png';
};

/**
 * 将 height / minHeight 配置规范为可用的 CSS 尺寸字符串
 * @param value 数字按 px 拼接；字符串原样返回
 * @param fallback 空值时的默认尺寸
 */
export const normalizeCssSize = (value?: number | string, fallback = '640px'): string => {
  if (value == null || value === '') {
    return fallback;
  }
  if (typeof value === 'number') {
    return `${value}px`;
  }
  return value;
};
