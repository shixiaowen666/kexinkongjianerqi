/**
 * 标题：    网站信息管理类型定义
 * 功能：    门户 Banner、底部信息、协议文件、业务模板相关 VO/表单类型
 * 说明：    与后端 data-property/website 模块接口字段对齐
 * 当前版本：1.0
 * 创建信息：Created by CodeBuddy on 2026-09-20
 */

/** Banner 场景枚举值（与后端 bannerType 字段对齐）：1-首页 2-特色专区 3-新闻中心 4-公示大厅 5-小程序首页 */
export type BannerTypeValue = 1 | 2 | 3 | 4 | 5;

/** Banner 图信息（与后端 /dataTradeWebsite/banners 返回结构对齐） */
export interface BannerVO {
  bannerId: string;
  /** 场景：1-首页 2-特色专区 3-新闻中心 4-公示大厅 5-小程序首页 */
  bannerType: BannerTypeValue;
  /** OSS 文件 ID */
  ossId?: string;
  /** 文件名 */
  ossIdFileName?: string;
  /** 图片访问地址 */
  ossIdFileUrl?: string;
  /** Banner 名称 */
  bannerName: string;
  /** 展示排序，数字越小越靠前 */
  sortNum: number;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
  /** 更新时间 */
  updateTime?: string;
}

/** 新增 Banner 接口请求体（与后端 /dataTradeWebsite/banners/save 对齐） */
export interface BannerSavePayload {
  /** 场景：1-首页 2-特色专区 3-新闻中心 4-公示大厅 */
  bannerType: BannerTypeValue;
  /** OSS 文件 ID（上传后由 OSS 服务返回） */
  ossId?: number | string;
  /** Banner 名称 */
  bannerName: string;
  /** 展示排序，数字越小越靠前 */
  sortNum: number;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
  bannerId?: string;
}

/** 修改 Banner 启用状态入参（与后端 /dataTradeWebsite/banners/changeStatus 对齐） */
export interface BannerStatusPayload {
  bannerId: string | number;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
}

/** 门户底部信息返回/编辑入参（GET/POST /dataTradeWebsite/portal-info） */
export interface WebsiteContactInfoVO {
  /** 联系邮箱 */
  contactEmail: string;
  /** 联系电话 */
  contactPhone: string;
  /** 工作时间 */
  workTime: string;
  /** 联系地址 */
  contactAddress: string;
  /** 微信公众号二维码 OSS 文件 ID */
  officialAccountOssId?: string | number;
  /** 小程序码 OSS 文件 ID */
  miniProgramOssId?: string | number;
  /** 微信公众号二维码 OSS 文件访问地址（回显用） */
  officialAccountOssIdFileUrl?: string;
  /** 小程序码 OSS 文件访问地址（回显用） */
  miniProgramOssIdFileUrl?: string;
}

/** 服务费与收款账户配置返回/编辑入参（GET/POST /dataTradeWebsite/service-fee） */
export interface WebsiteFeeAccountVO {
  /** 默认收费比例（%） */
  defaultFeeRate: number;
  /** 收款户名 */
  accountName: string;
  /** 开户银行 */
  bankName: string;
  /** 银行账号 */
  bankAccount: string;
}

/** 文件标签 */
export interface DocFileTag {
  label: string;
  /** primary-蓝边 / warning-橙色 / info-灰边 */
  type?: 'primary' | 'warning' | 'info';
}

/** 协议/模板文件 */
export interface DocFileVO {
  id: string;
  /** 后端配置主键（协议/模板配置项），修改时必传 */
  fileConfigId?: string | number;
  /** 类型标识：协议 1-用户服务协议 2-数据产品交易协议；业务模板 1-数据产品交付方式说明模板 2-使用方认证指南模板 3-提供方认证指南模板 4-服务商认证指南模板（保存时传给后端） */
  configFileType?: number;
  /** 文件名称（卡片标题，始终保持模板静态名称） */
  name: string;
  /** 上传后的原始文件名（含后缀），仅供预览/下载使用，不展示在卡片上 */
  fileName?: string;
  /** 文件类型图标 */
  fileType: 'PDF' | 'DOC';
  /** 场景/状态标签 */
  tags: DocFileTag[];
  /** 是否已上传 */
  uploaded: boolean;
  /** 是否启用 */
  enabled: boolean;
  /** 文件大小文案，如 512 KB */
  fileSize?: string;
  /** 更新人 */
  updateName?: string;
  /** 说明文案 */
  desc?: string;
  /** 未上传时的格式提示 */
  uploadTip?: string;
  ossId?: string;
  fileUrl?: string;
}

/** 协议文件配置（与后端 GET /dataTradeWebsite/agreements 返回结构对齐） */
export interface WebsiteAgreementVO {
  /** 配置主键：修改时必传 */
  fileConfigId?: string | number;
  /** 类型标识：协议 1-用户服务协议 2-数据产品交易协议；业务模板 1-数据产品交付方式说明模板 2-使用方认证指南模板 3-提供方认证指南模板 4-服务商认证指南模板 */
  configFileType?: number;
  /** OSS 文件 ID */
  ossId?: string | number;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
  /** 文件名（兼容字段，部分接口以 fileName 返回） */
  fileName?: string;
  /** 文件名 */
  ossIdFileName?: string;
  /** 文件访问地址 */
  ossIdFileUrl?: string;
  /** 协议名称 */
  fileConfigName?: string;
  /** 协议名称（兼容字段） */
  agreementName?: string;
  /** 备注说明 */
  remark?: string;
  /** 更新人 */
  updateName?: string;
  /** 更新时间 */
  updateTime?: string;
  /** OSS 文件详情（含 ext1 扩展信息，ext1 内有 fileSize 字节数） */
  file?: WebsiteOssFileVO;
}

/** OSS 文件详情（接口返回的 file 对象） */
export interface WebsiteOssFileVO {
  /** OSS 文件 ID */
  ossId?: string | number;
  /** 存储文件名 */
  name?: string;
  /** 文件访问地址 */
  url?: string;
  /** 上传时的原始文件名 */
  originalName?: string;
  /** 文件后缀，如 .docx */
  fileSuffix?: string;
  /** 扩展信息 JSON 字符串，解析后含 fileSize（字节）、contentType 等 */
  ext1?: string;
}

/** 协议文件新增/编辑入参（与后端 POST /dataTradeWebsite/agreements/save 对齐） */
export interface WebsiteAgreementSavePayload {
  /** 配置主键：修改时必传，新增不传 */
  fileConfigId?: string | number;
  /** 类型标识（协议与业务模板保存时传）：协议 1-用户服务协议 2-数据产品交易协议；业务模板 1-数据产品交付方式说明模板 2-使用方认证指南模板 3-提供方认证指南模板 4-服务商认证指南模板 */
  configFileType?: number;
  /** OSS 文件 ID */
  ossId: string | number;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
}

/** 协议文件启用/停用入参（与后端 POST /dataTradeWebsite/agreements/changeStatus 对齐） */
export interface WebsiteAgreementStatusPayload {
  /** 配置主键 */
  fileConfigId: string | number;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
}
