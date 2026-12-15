/** 新闻视图对象（对应后端 NewsInfoVo） */
export interface NewsInfoVo {
  /** 主键ID */
  infoId: number;
  /** 分类 */
  category: string;
  /** 新闻标题 */
  newsTitle: string;
  /** 封面图片 ossId */
  coverImg: string;
  /** 封面图片访问地址 */
  coverImgFileUrl?: string;
  /** 封面视频 */
  coverVideo: string;
  /** 附件 */
  attachment: string;
  /** 作者 */
  author: string;
  /** 新闻摘要 */
  newsSummary: string;
  /** 新闻正文（HTML） */
  newsContent: string;
  /** 新闻来源 */
  newsSource: string;
  /** 排序值 */
  sortNum: number;
  /** 上下架状态：0草稿 1已发布 2已下架 */
  publishStatus: string;
  /** 浏览量 */
  viewCount: number;
  /** 发布时间 */
  publishTime: string;
  /** 创建时间 */
  createTime: string;
  /** 创建人账号 */
  createUserName: string;
}

/** 新闻列表查询参数（对应 GET /news/list 全部可选参数） */
export interface NewsListQuery {
  /** 主键ID */
  infoId?: number;
  /** 分类 */
  category?: string;
  /** 新闻标题（模糊搜索） */
  newsTitle?: string;
  /** 封面图片 */
  coverImg?: string;
  /** 封面视频 */
  coverVideo?: string;
  /** 附件 */
  attachment?: string;
  /** 作者 */
  author?: string;
  /** 新闻摘要 */
  newsSummary?: string;
  /** 新闻正文 */
  newsContent?: string;
  /** 新闻来源 */
  newsSource?: string;
  /** 排序值 */
  sortNum?: number;
  /** 上下架状态：0草稿 1已发布 2已下架 */
  publishStatus?: string;
  /** 浏览量 */
  viewCount?: number;
  /** 发布时间 */
  publishTime?: string;
  /** 创建部门 */
  createDept?: number;
  /** 创建者 */
  createBy?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新者 */
  updateBy?: number;
  /** 更新时间 */
  updateTime?: string;
  /** 创建开始时间 */
  createBeginTime?: string;
  /** 创建结束时间 */
  createEndTime?: string;
  /** 发布开始时间 */
  publishBeginTime?: string;
  /** 发布结束时间 */
  publishEndTime?: string;
  /** 当前页数 */
  pageNum?: number;
  /** 分页大小 */
  pageSize?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向 desc/asc */
  isAsc?: string;
}

/** 分页列表响应（对应后端 TableDataInfoNewsInfoVo） */
export interface TableDataInfoNewsInfoVo {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: NewsInfoVo[];
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
}

/** 详情响应（对应后端 RNewsInfoVo） */
export interface RNewsInfoVo {
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 数据对象 */
  data: NewsInfoVo;
}
