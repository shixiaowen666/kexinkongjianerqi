/**
 * 标题：      fileUpload.ts
 * 功能：      主体认证文件上传校验、真实上传与 OSS 信息解析
 * 说明：
 *   1. 图片（png/jpg）上传前本地校验格式与大小（≤10MB）
 *   2. 上传走 /resource/oss/upload，表单以 ossId 为准持久化
 *   3. 预览/回填可按需 listByIds 解析 url 与 originalName
 *   4. 提交时 resolveUploadedDocSubmitValue 优先取 ossId，兼容历史仅 url
 * 使用组件：  imageUploadField、commitmentFileUpload 等
 * 开发信息：   Created by 郭旭东 2026-07-01；2026-08-07 移除文档直传孤儿函数（改由 DragFileUpload）
 */
import { ElMessage } from 'element-plus';
import { uploadVerificationImage } from '@/api/accountVerification';
import type { VerificationFileUploadVO } from '@/api/accountVerification/types';
import { listByIds } from '@/api/system/oss';
import { isUploadedDocFile, type UploadedDocFile, type UploadedDocFileValue } from '@/api/accountVerification/sharedFormTypes';

/** 图片类允许的扩展名（营业执照、身份证正反面等） */
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
/** 单文件大小上限（MB） */
const MAX_DOC_SIZE_MB = 10;

/** 上传接口响应的宽松形态（兼容直接 VO 或 { code, data } 包装） */
interface UploadApiResult {
  code?: number;
  msg?: string;
  data?: VerificationFileUploadVO;
}

/**
 * 上传成功后表单使用的文件结果
 * 业务以 ossId 为准；url/name 用于即时预览与展示
 */
export interface VerificationUploadedFile {
  /** OSS 文件 ID，提交与回填主键 */
  ossId: string;
  /** 可访问地址（可能为空，预览时可再查） */
  url: string;
  /** 展示用原始文件名 */
  name: string;
}

/**
 * 校验图片文件格式与大小
 * 不通过时已 ElMessage 提示
 * @returns true 可继续上传
 */
export const validateImageFile = (file: File): boolean => {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!IMAGE_EXTENSIONS.includes(extension)) {
    ElMessage.error('上传文件格式仅支持 png、jpg');
    return false;
  }
  if (file.size / 1024 / 1024 > MAX_DOC_SIZE_MB) {
    ElMessage.error('上传文件大小不能超过10mb');
    return false;
  }
  return true;
};

/**
 * 是否为可直接预览的远程/本地地址（http、https、data、blob）
 * 用于区分「直链 url」与「纯 ossId」字符串
 */
export const isPreviewableFileUrl = (value: string): boolean => {
  return /^(https?:|data:|blob:)/i.test(value);
};

/**
 * 从上传接口响应中取出含 ossId 的文件信息
 * 兼容：顶层即 VO，或套在 data 内
 */
const resolveUploadResult = (payload: UploadApiResult | VerificationFileUploadVO | undefined): VerificationFileUploadVO | null => {
  if (!payload) {
    return null;
  }
  if ('ossId' in payload && payload.ossId != null && payload.ossId !== '') {
    return payload as VerificationFileUploadVO;
  }
  const nested = (payload as UploadApiResult).data;
  if (nested?.ossId != null && nested.ossId !== '') {
    return nested;
  }
  return null;
};

/** 将接口 VO 规范为前端统一的 VerificationUploadedFile */
const toUploadedFile = (data: VerificationFileUploadVO, fallbackName: string): VerificationUploadedFile => {
  return {
    ossId: String(data.ossId),
    url: data.url || '',
    name: data.originalName || data.fileName || fallbackName
  };
};

/**
 * 上传认证图片（营业执照、证件照等），返回 ossId 及预览信息
 * @throws 未返回 ossId 时抛错
 */
export const uploadVerificationImageFile = async (file: File): Promise<VerificationUploadedFile> => {
  const res = (await uploadVerificationImage(file)) as UploadApiResult;
  const data = resolveUploadResult(res);
  if (!data) {
    throw new Error(res?.msg || '上传失败，未返回文件ID');
  }
  return toUploadedFile(data, file.name);
};

/**
 * 根据单个 ossId 解析可预览的访问地址
 * GET /resource/oss/listByIds/{ossId}
 * @returns url；查不到则空串
 */
export const resolveOssPreviewUrl = async (ossId: string | number): Promise<string> => {
  if (ossId == null || ossId === '') {
    return '';
  }
  const res = (await listByIds(ossId)) as { data?: Array<{ url?: string }> };
  const list = res?.data;
  if (!Array.isArray(list) || !list.length) {
    return '';
  }
  return list[0]?.url || '';
};

/**
 * 按多个 ossId 批量查询 OSS 信息，组装为 UploadedDocFile Map
 * 用于企业认证撤销回填：不依赖 session 中的文件名/url
 * GET /resource/oss/listByIds/{ossIds}
 *
 * 接口失败或部分缺失时：仍用 fallbackName + ossId 占位，避免整段回填丢失
 *
 * @param items 待查询的 ossId 与展示名兜底
 * @returns key 为 ossId 字符串的 Map
 */
export const resolveUploadedDocFilesByOssIds = async (
  items: Array<{ ossId: string; fallbackName: string }>
): Promise<Map<string, UploadedDocFile>> => {
  const result = new Map<string, UploadedDocFile>();
  const uniqueIds = [...new Set(items.map((item) => item.ossId).filter(Boolean))];
  if (!uniqueIds.length) {
    return result;
  }

  const fallbackById = new Map(items.map((item) => [item.ossId, item.fallbackName]));

  try {
    const res = (await listByIds(uniqueIds.join(','))) as {
      data?: Array<{ ossId?: string | number; url?: string; originalName?: string; fileName?: string }>;
    };
    const list = Array.isArray(res?.data) ? res.data : [];

    list.forEach((oss) => {
      if (oss.ossId == null || oss.ossId === '') {
        return;
      }
      const id = String(oss.ossId);
      result.set(id, {
        name: oss.originalName || oss.fileName || fallbackById.get(id) || '已上传文件.pdf',
        url: oss.url || '',
        ossId: id
      });
    });
  } catch {
    // 接口失败时仍保留 ossId，避免回填整段丢失
  }

  uniqueIds.forEach((id) => {
    if (!result.has(id)) {
      result.set(id, {
        name: fallbackById.get(id) || '已上传文件.pdf',
        url: '',
        ossId: id
      });
    }
  });

  return result;
};

/**
 * 提交时取文档字段值：优先 ossId，无则回退 url（兼容历史回填）
 * @returns 空串表示未上传
 */
export const resolveUploadedDocSubmitValue = (file: UploadedDocFileValue): string => {
  if (!isUploadedDocFile(file)) {
    return '';
  }
  if (file.ossId != null && file.ossId !== '') {
    return String(file.ossId);
  }
  return file.url || '';
};
