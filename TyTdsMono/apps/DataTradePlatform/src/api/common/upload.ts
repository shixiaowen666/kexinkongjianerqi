/**
 * 文件名：     upload.ts
 * 功能：       文件上传API接口
 * 说明：       封装文件上传相关接口
 * 当前版本：   1.0
 * 创建信息：   Created by 李杰 on 2026-07-03
 * 修改记录：
 * 修改人：      李杰
 *   - 2026-07-03：创建文件上传API接口文件
 */

import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 文件上传返回结果
 */
export interface UploadResponse {
  url: string; // 文件访问URL
  fileName: string; // 文件名
  ossId: string; // 对象存储主键
}

/**
 * 预览文件参数
 */
export interface PreviewParams {
  year: number; // 文件年份
  month: string; // 文件月份
  day: string; // 文件日期
  fileName: string; // 文件名
}

/**
 * 上传文件到 OSS（公共上传接口）
 * POST /resource/oss/upload
 * @param file 文件对象
 * @returns 上传结果 { url, fileName, ossId }
 */
export const uploadFile = async (file: File): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const res = (await request({
    url: '/resource/oss/upload',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })) as { code?: number; msg?: string; data?: UploadResponse };

  if (res.code === 200 && res.data?.ossId) {
    return res.data;
  }
  throw new Error(res.msg || '上传失败');
};

/**
 * 上传文件到服务器本地目录
 * @param file 文件对象
 * @returns 上传结果(包含文件URL)
 */
export const uploadFileToLocal = (file: File): AxiosPromise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  return request({
    url: '/resource/oss/upload/local',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

/**
 * 构建本地文件预览URL
 * @param params 预览参数
 * @returns 预览URL
 */
export const buildPreviewUrl = (params: PreviewParams): string => {
  const { year, month, day, fileName } = params;
  return `/resource/oss/preview/local/${year}/${month}/${day}/${fileName}`;
};

/**
 * 从上传返回的URL中提取预览参数
 * @param url 上传返回的URL,格式如: /resource/oss/preview/local/2026/06/24/xxx.png
 * @returns 预览参数对象,如果URL格式不匹配则返回null
 */
export const parsePreviewUrl = (url: string): PreviewParams | null => {
  const match = url.match(/\/resource\/oss\/preview\/local\/(\d+)\/(\d+)\/(\d+)\/(.+)/);
  if (!match) return null;

  return {
    year: parseInt(match[1]),
    month: match[2],
    day: match[3],
    fileName: match[4]
  };
};
