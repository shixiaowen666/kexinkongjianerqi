export interface TableRow {
  infoId: string;
  newsTitle: string;
  publishStatus: string;
  category?: string;
  author?: string;
  createUser?: string;
  createTime?: string;
  publishTime?: string;
}

export interface QueryParam {
  newsTitle: string;
  category: string;
  publishStatus: string;
  createBeginTime: string;
  createEndTime: string;
  publishBeginTime: string;
  publishEndTime: string;
  pageNum: number;
  pageSize: number;
}

/** 详情返回的文件项 */
export interface NewsFileItem {
  ossId?: string | number;
  fileName?: string;
  fileUrl?: string;
}

/** 新闻表单 / 详情 */
export interface NewsFormData {
  infoId?: string;
  newsTitle: string;
  author?: string;
  category: string;
  newsContent?: string;
  newsSummary?: string | null;
  newsSource?: string | null;
  /** 封面图 ossId */
  coverImg?: string;
  coverImgFileName?: string;
  coverImgFileUrl?: string;
  coverImgList?: NewsFileItem[];
  coverVideo?: string | null;
  /** 附件 ossId，多个用逗号拼接 */
  attachment?: string;
  attachmentName?: string;
  attachmentList?: NewsFileItem[];
  sortNum?: number | null;
  publishStatus?: string;
  viewCount?: number;
  publishTime?: string | null;
  createTime?: string;
  createUserName?: string | null;
}

export type AddFormData = NewsFormData;
