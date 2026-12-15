import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { DataPropertyOssFileJsonItem } from '@/api/dataProperty/oss';

const BASE_URL = '/data-trade/website';

export type WebsiteContentType = 'userAgreement' | 'privacyPolicy';

/** 网站管理详情（后端 DataPropertyWebsiteVo） */
export interface DataPropertyWebsiteVo {
  websiteId?: string | number;
  siteName?: string;
  icpRecord?: string;
  copyrightText?: string;
  /** Logo 回显列表 */
  fileJson?: DataPropertyOssFileJsonItem[];
  /** @deprecated 兼容旧字段，优先使用 fileJson */
  logoUrl?: string;
  /** @deprecated 兼容旧字段，优先使用 fileJson[].ossId */
  ossId?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactAddress?: string;
}

/** 查询网站管理响应（首次无数据时 data 为 null） */
export interface WebsiteDetailResult {
  code?: number;
  msg?: string;
  data?: DataPropertyWebsiteVo | null;
}

/** 新增或修改网站管理 */
export interface WebsiteSavePayload {
  websiteId?: string | number;
  siteName: string;
  icpRecord?: string;
  copyrightText?: string;
  ossId?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactAddress?: string;
}

/**
 * 查询网站管理（全局唯一数据）
 */
export const getWebsiteDetail = (): AxiosPromise<WebsiteDetailResult> => {
  return request({
    url: `${BASE_URL}/getWebsite`,
    method: 'get'
  });
};

/**
 * 新增或修改网站管理
 * websiteId 为空时新增，不为空时修改
 */
export const saveOrUpdateWebsite = (data: WebsiteSavePayload) => {
  return request({
    url: `${BASE_URL}/saveOrUpdate`,
    method: 'post',
    data
  });
};

/**
 * 下载内容（用户协议或隐私政策）
 */
export const downloadWebsiteContent = (type: WebsiteContentType) => {
  return request({
    url: `${BASE_URL}/download`,
    method: 'get',
    params: { type },
    responseType: 'text'
  });
};

/**
 * 上传内容（用户协议或隐私政策）
 */
export const uploadWebsiteContent = (
  type: WebsiteContentType,
  content: string,
  websiteId?: string | number | null
) => {
  return request({
    url: `${BASE_URL}/uploadContent`,
    method: 'post',
    params: {
      type,
      ...(websiteId != null ? { websiteId } : {})
    },
    data: content,
    headers: {
      'Content-Type': 'text/html;charset=utf-8',
      repeatSubmit: false
    }
  });
};
