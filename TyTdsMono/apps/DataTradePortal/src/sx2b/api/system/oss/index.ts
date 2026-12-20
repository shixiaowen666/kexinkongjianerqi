import axios from 'axios';
import FileSaver from 'file-saver';
import request from '@/utils/request';
import { globalHeaders } from '@/utils/request';
import { blobValidate } from '@/utils/ruoyi';
import { ElLoading, ElMessage } from 'element-plus';
import type { OssVO } from './types';

/**
 * 文件接口统一直连一期 /resource/oss/...（前端沿用一期 request 与 token），
 * 上传/回显/下载/预览/删除均由一期文件服务处理。
 */
const ossBaseUrl = () => import.meta.env.VITE_APP_BASE_API;

/** 上传地址 */
export const ossUploadUrl = () => `${ossBaseUrl()}/resource/oss/upload`;

/** 按 ossId 串查询（回显用） */
export function listByIds(ossId: string | number): Promise<{ code: number; msg?: string; data: OssVO[] }> {
  return request({ url: '/resource/oss/listByIds/' + ossId, method: 'get' }) as any;
}

/** 删除文件：PUT /resource/oss/{ossIds}（一期） */
export function delOss(ossId: string | number | Array<string | number>) {
  return request({ url: '/resource/oss/' + ossId, method: 'put' });
}

/** 预览：GET /resource/oss/preview/{ossId}，返回 Blob */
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

/** 下载：GET /resource/oss/download/{ossId}，带鉴权保存文件 */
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
