/*
 * 标题：      api/FilePreview/index.ts
 * 功能：      文件预览相关接口封装
 * 说明：      预览优先按 OSS ID 走 /resource/oss/preview；无 ossId 时按 fileUrl 拉取；
 *            另提供 downloadOssFileBuffer 走 /resource/oss/download（缩略图等需下载场景）
 * 开发信息：   Created by 郭旭东 2026-07-22
 * 修改记录：
 *   - 2026-07-27：下载结果校验 JSON 错误体，避免把接口错误当文件解析
 *   - 2026-09-24：预览改为 GET /resource/oss/preview/{ossId}，与下载接口分离 (修改人：郭旭东)
 */
import axios from 'axios';
import { globalHeaders } from '@/utils/request';
import { blobValidate } from '@/utils/ruoyi';

const readBlobAsArrayBuffer = async (blob: Blob): Promise<ArrayBuffer> => {
  // 后端失败时可能仍返回 JSON Blob（type=application/json）
  if (!blobValidate(blob)) {
    const text = await blob.text();
    try {
      const json = JSON.parse(text);
      throw new Error(json.msg || json.message || '文件下载失败');
    } catch (err: any) {
      if (err?.message && err.message !== '文件下载失败' && !String(err.message).includes('JSON')) {
        throw err;
      }
      throw new Error('文件下载失败');
    }
  }

  const buffer = await blob.arrayBuffer();
  // 部分网关把 JSON 错误标成 octet-stream，用内容再拦一层
  if (buffer.byteLength > 0) {
    const first = new Uint8Array(buffer.slice(0, 1))[0];
    if (first === 0x7b) {
      // '{'
      try {
        const json = JSON.parse(new TextDecoder().decode(buffer));
        if (json && (json.code != null || json.msg != null || json.message != null)) {
          throw new Error(json.msg || json.message || '文件下载失败');
        }
      } catch (err: any) {
        if (err?.message && !String(err.message).includes('JSON')) {
          throw err;
        }
      }
    }
  }
  return buffer;
};

/**
 * 按 OSS ID 鉴权拉取预览文件，返回 ArrayBuffer
 * GET /resource/oss/preview/{ossId}
 */
export const previewOssFileBuffer = async (ossId: string | number): Promise<ArrayBuffer> => {
  const res = await axios.get(`${import.meta.env.VITE_APP_BASE_API}/resource/oss/preview/${ossId}`, {
    responseType: 'blob',
    headers: globalHeaders()
  });
  return readBlobAsArrayBuffer(res.data as Blob);
};

/**
 * 按 OSS ID 鉴权下载文件，返回 ArrayBuffer（缩略图等场景）
 * GET /resource/oss/download/{ossId}
 */
export const downloadOssFileBuffer = async (ossId: string | number): Promise<ArrayBuffer> => {
  const res = await axios.get(`${import.meta.env.VITE_APP_BASE_API}/resource/oss/download/${ossId}`, {
    responseType: 'blob',
    headers: globalHeaders()
  });
  return readBlobAsArrayBuffer(res.data as Blob);
};

/**
 * 按文件访问地址拉取内容，返回 ArrayBuffer（供预览）
 */
export const fetchFileBufferByUrl = async (fileUrl: string): Promise<ArrayBuffer> => {
  const res = await axios.get(fileUrl, {
    responseType: 'blob',
    headers: globalHeaders()
  });
  return readBlobAsArrayBuffer(res.data as Blob);
};

/**
 * 统一获取预览文件二进制：优先 ossId（走 preview 接口），其次 fileUrl
 */
export const fetchFilePreviewBuffer = async (options: { ossId?: string | number; fileUrl?: string }): Promise<ArrayBuffer> => {
  const { ossId, fileUrl } = options;
  if (ossId !== '' && ossId != null) {
    return previewOssFileBuffer(ossId);
  }
  if (fileUrl) {
    return fetchFileBufferByUrl(fileUrl);
  }
  throw new Error('暂无可预览的文件');
};
