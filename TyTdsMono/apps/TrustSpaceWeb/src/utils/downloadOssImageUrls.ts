/*
 * 标题：      downloadOssImageUrls.ts
 * 功能：      按 OSS ID 批量鉴权下载图片，生成可给 el-image 使用的 blob URL
 * 说明：      使用 GET /resource/oss/download/{ossId}；多 ID 并行下载；调用方负责 revoke
 * 版本：      1.0.0
 * 创建人：    郭旭东
 * 创建时间：  2026-09-13
 * 修改记录：
 *   - 2026-09-13：初版，支持逗号分隔 ossId 解析与批量下载
 */

import { downloadOssFileBuffer } from '@/api/FilePreview';

/**
 * 解析逗号分隔的 OSS ID 串
 * @param raw dataProductOthersEntity.productImgOssId 等字段
 */
export const parseOssIdList = (raw?: string | number | null): string[] => {
  if (raw == null || raw === '') return [];
  return String(raw)
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
};

/** 根据文件头推断图片 MIME，便于 blob URL 预览 */
const sniffImageMime = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer.slice(0, 12));
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return 'application/octet-stream';
};

/**
 * 按 ossId 列表鉴权下载图片，返回 object URL 列表（顺序与入参一致，失败项跳过）
 * @param ossIds OSS 主键列表
 */
export const downloadOssImagesAsObjectUrls = async (ossIds: string[]): Promise<string[]> => {
  if (!ossIds.length) return [];

  const settled = await Promise.all(
    ossIds.map(async (ossId) => {
      try {
        const buffer = await downloadOssFileBuffer(ossId);
        const blob = new Blob([buffer], { type: sniffImageMime(buffer) });
        return URL.createObjectURL(blob);
      } catch (error) {
        console.error(`产品图片下载失败 ossId=${ossId}`, error);
        return '';
      }
    })
  );

  return settled.filter(Boolean);
};

/**
 * 释放 blob object URL，避免内存泄漏
 * @param urls createObjectURL 生成的地址列表
 */
export const revokeObjectUrls = (urls: string[]) => {
  urls.forEach((url) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  });
};
