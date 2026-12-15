import request from '@/utils/request';

/** OSS 上传结果 */
export interface OssUploadResult {
  /** 文件访问地址 */
  url: string;
  /** 文件名 */
  fileName: string;
  /** OSS 存储 ID */
  ossId: string;
}

/** OSS 上传响应 */
interface OssUploadResponse {
  code: number;
  msg: string;
  data: OssUploadResult;
}

/**
 * 上传文件到 OSS
 * @param file 要上传的文件
 * @returns 上传结果 { url, fileName, ossId }
 */
export const uploadFile = async (file: File): Promise<OssUploadResult> => {
  const formData = new FormData();
  formData.append('file', file);

  const res: OssUploadResponse = await request({
    url: '/resource/oss/upload',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' }
  });

  if (res.code === 200 && res.data?.ossId) {
    return res.data;
  }
  throw new Error(res.msg || '上传失败');
};
