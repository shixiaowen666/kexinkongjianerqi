import request from '@/utils/request';
import type { AxiosProgressEvent } from 'axios';

const BASE_URL = '/data-trade/dataPropertyOssConfig';

/** 数据产权 OSS 业务类型 */
export type DataPropertyOssBusinessType =
  | 'data_property_banner'
  | 'data_property_partner'
  | 'data_property_website'
  | 'data_property'
  | 'data_property_help_center'
  | 'data_property_objection';

/** 各业务类型允许上传的文件扩展名（不含点） */
export const DATA_PROPERTY_OSS_FILE_TYPES: Record<DataPropertyOssBusinessType, readonly string[]> = {
  data_property_partner: ['jpg', 'png'],
  data_property_website: ['jpg', 'png'],
  data_property: ['rar', 'zip', 'doc', 'docx', 'pdf'],
  data_property_objection: ['rar', 'zip', 'doc', 'docx', 'pdf', 'jpg', 'png'],
  data_property_banner: ['jpg', 'png'],
  data_property_help_center: ['rar', 'zip', 'doc', 'docx', 'pdf', 'jpg', 'png']
};

/** 生成 el-upload / input accept 属性值 */
export const getDataPropertyOssFileAccept = (businessType: DataPropertyOssBusinessType) =>
  DATA_PROPERTY_OSS_FILE_TYPES[businessType].map((type) => `.${type}`).join(',');

/** 从文件名解析扩展名 */
export const getDataPropertyOssFileExtension = (fileName: string) => (fileName.split('.').pop() || '').toLowerCase();

/** 判断文件扩展名是否符合业务类型要求 */
export const isAllowedDataPropertyOssFile = (fileName: string, businessType: DataPropertyOssBusinessType) =>
  DATA_PROPERTY_OSS_FILE_TYPES[businessType].includes(getDataPropertyOssFileExtension(fileName));

/** 生成不支持格式时的提示文案 */
export const getDataPropertyOssFileTypeWarning = (businessType: DataPropertyOssBusinessType) =>
  `仅支持 ${DATA_PROPERTY_OSS_FILE_TYPES[businessType].map((type) => `.${type}`).join(' ')}`;

/** 生成上传区域格式说明文案 */
export const getDataPropertyOssFileTypeTip = (businessType: DataPropertyOssBusinessType, prefix = '支持扩展名：') =>
  `${prefix}${DATA_PROPERTY_OSS_FILE_TYPES[businessType].map((type) => `.${type}`).join(' ')}`;

/** 上传成功后的单文件信息（与列表回显 fileJson 项结构一致） */
export interface DataPropertyOssUploadItem {
  ossId: string;
  name: string;
  url: string;
  originalName?: string;
  fileSuffix?: string;
  ext1?: string;
}

/** 业务接口回显的文件 JSON 项 */
export type DataPropertyOssFileJsonItem = Partial<DataPropertyOssUploadItem> & {
  ossId?: string;
  url?: string;
};

/** 取 fileJson 首个有效文件 */
export const getFirstOssFileJson = (fileJson?: DataPropertyOssFileJsonItem[] | null) => {
  if (!Array.isArray(fileJson) || !fileJson.length) return undefined;
  return fileJson[0];
};

/** 规范化 fileJson 列表 */
export const getOssFileJsonList = (fileJson?: DataPropertyOssFileJsonItem[] | null) => {
  return Array.isArray(fileJson) ? fileJson.filter(Boolean) : [];
};

/** 从 fileJson 解析展示文件名（优先 originalName） */
export const getOssFileDisplayName = (file?: DataPropertyOssFileJsonItem | null) => {
  if (!file) return '';
  const normalize = (value?: string | null) => {
    const text = String(value || '').trim();
    if (!text || text === '-' || text === '--') return '';
    return text;
  };
  if (file.originalName) {
    const originalName = normalize(file.originalName);
    if (originalName) return originalName;
  }
  if (file.name) {
    const segments = file.name.split('/');
    const name = normalize(segments[segments.length - 1] || file.name);
    if (name) return name;
  }
  if (file.url) {
    try {
      const pathname = new URL(file.url, window.location.origin).pathname;
      return decodeURIComponent(pathname.split('/').pop() || file.url);
    } catch {
      return file.url.split('/').pop() || file.url;
    }
  }
  return file.ossId ? String(file.ossId) : '';
};

/** 从业务行数据解析回显文件（优先 fileJson） */
export const resolveOssEchoFile = (row?: {
  fileJson?: DataPropertyOssFileJsonItem[] | null;
  fileUrl?: string;
  logoUrl?: string;
  ossId?: string | number;
} | null) => {
  const file = getFirstOssFileJson(row?.fileJson);
  const url = file?.url || row?.fileUrl || row?.logoUrl || '';
  const ossId = file?.ossId || (row?.ossId != null && row.ossId !== '' ? String(row.ossId) : '');
  const name = getOssFileDisplayName(file) || getOssFileDisplayName({ url, ossId });
  return { file, url, ossId, name };
};

/** 从 fileJson 解析全部回显文件（多文件场景） */
export const resolveOssEchoFiles = (row?: {
  fileJson?: DataPropertyOssFileJsonItem[] | null;
  fileUrl?: string;
  ossId?: string | number;
} | null) => {
  const list = getOssFileJsonList(row?.fileJson);
  if (list.length) {
    return list
      .map((file) => ({
        file,
        url: file.url || '',
        ossId: file.ossId ? String(file.ossId) : '',
        name: getOssFileDisplayName(file)
      }))
      .filter((item) => !!(item.url || item.ossId || item.name));
  }
  const single = resolveOssEchoFile(row);
  return single.url || single.ossId ? [single] : [];
};

export interface DataPropertyOssUploadOptions {
  /** 上传进度回调（0-100） */
  onProgress?: (percent: number) => void;
}

/**
 * 判断文件名是否与已有列表重复（多文件上传去重）
 */
export const hasDuplicateFileName = (fileName: string, existingNames: Array<string | undefined | null>) => {
  if (!fileName) return false;
  return existingNames.some((name) => !!name && name === fileName);
};

/**
 * 上传文件到数据产权 OSS（支持多文件）
 * POST /data-trade/dataPropertyOssConfig/upload
 */
export const uploadDataPropertyOss = async (
  businessType: DataPropertyOssBusinessType,
  files: File | File[],
  options?: DataPropertyOssUploadOptions
): Promise<DataPropertyOssUploadItem[]> => {
  const fileList = Array.isArray(files) ? files : [files];
  if (!fileList.length) {
    throw new Error('请选择要上传的文件');
  }

  const formData = new FormData();
  formData.append('businessType', businessType);
  fileList.forEach((file) => {
    formData.append('files', file);
  });

  const res = (await request({
    url: `${BASE_URL}/upload`,
    method: 'post',
    data: formData,
    headers: {
      repeatSubmit: false
    },
    onUploadProgress: (event: AxiosProgressEvent) => {
      if (!options?.onProgress || !event.total) return;
      const percent = Math.min(99, Math.round((event.loaded * 100) / event.total));
      options.onProgress(percent);
    }
  })) as { code?: number; msg?: string; data?: DataPropertyOssUploadItem[] };

  if (res.code === 200 && Array.isArray(res.data) && res.data.length) {
    options?.onProgress?.(100);
    return res.data;
  }
  throw new Error(res.msg || '上传失败');
};

/**
 * 上传单个文件，直接返回首个结果
 */
export const uploadDataPropertyOssFile = async (
  businessType: DataPropertyOssBusinessType,
  file: File,
  options?: DataPropertyOssUploadOptions
): Promise<DataPropertyOssUploadItem> => {
  const list = await uploadDataPropertyOss(businessType, file, options);
  return list[0];
};
