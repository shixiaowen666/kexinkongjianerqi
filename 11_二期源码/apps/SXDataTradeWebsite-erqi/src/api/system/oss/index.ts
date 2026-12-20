import axios from 'axios';
import FileSaver from 'file-saver';
import { globalHeaders } from '@/utils/request';
import { blobValidate } from '@/utils/ruoyi';
import { ElLoading, ElMessage } from 'element-plus';
import { OssQuery, OssVO } from './types';
import { AxiosPromise } from 'axios';

/**
 * 文件相关接口直接沿用一期上传/文件服务（/phase1-api），不再经二期后端转发；
 * 上传后的文件信息由二期业务接口落二期数据库。
 */
const ossBaseUrl = () => (import.meta.env.VITE_APP_PHASE1_BASE_API || '/phase1-api');

// 查询OSS对象存储列表
export function listOss(query: OssQuery): Promise<any> {
  return axios.get(`${ossBaseUrl()}/resource/oss/list`, { params: query, headers: globalHeaders() }).then((res) => res.data);
}

// 查询OSS对象基于id串
export function listByIds(ossId: string | number): Promise<any> {
  return axios.get(`${ossBaseUrl()}/resource/oss/listByIds/${ossId}`, { headers: globalHeaders() }).then((res) => res.data);
}

// 删除OSS对象存储
export function delOss(ossId: string | number | Array<string | number>) {
  return axios.put(`${ossBaseUrl()}/resource/oss/${ossId}`, null, { headers: globalHeaders() }).then((res) => res.data);
}


/** 预览文件：GET /resource/oss/preview/{ossId}，返回 Blob */
export async function previewOss(ossId: string | number): Promise<Blob> {
  const res = await axios.get(`${ossBaseUrl()}/resource/oss/preview/${ossId}`, {
    responseType: 'blob',
    headers: globalHeaders()
  });
  if (!blobValidate(res.data)) {
    const text = await (res.data as Blob).text();
    let msg = '文件预览失败';
    try { msg = JSON.parse(text).msg || msg; } catch { /* ignore */ }
    throw new Error(msg);
  }
  return res.data as Blob;
}

/** 下载文件：GET /resource/oss/download/{ossId}，带鉴权保存文件 */
export async function downloadOss(ossId: string | number, name?: string) {
  const loading = ElLoading.service({ text: '正在下载数据，请稍候', background: 'rgba(0, 0, 0, 0.7)' });
  try {
    const res = await axios.get(`${ossBaseUrl()}/resource/oss/download/${ossId}`, {
      responseType: 'blob',
      headers: globalHeaders()
    });
    if (!blobValidate(res.data)) {
      const text = await (res.data as Blob).text();
      let msg = '文件下载失败';
      try { msg = JSON.parse(text).msg || msg; } catch { /* ignore */ }
      ElMessage.error(msg);
      return;
    }
    const headerName = res.headers?.['download-filename'];
    const fileName = name || (headerName ? decodeURIComponent(String(headerName)) : `file-${ossId}`);
    FileSaver.saveAs(new Blob([res.data], { type: 'application/octet-stream' }), fileName);
  } catch (e) {
    console.error(e);
    ElMessage.error('下载文件出现错误，请联系管理员！');
  } finally {
    loading.close();
  }
}
