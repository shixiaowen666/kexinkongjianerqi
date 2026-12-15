/**
 * 标题：      productDispute/types.ts
 * 功能：      数据产品公示相关类型
 * 说明：      对接 Apifox「数据相关接口 / 数据产品公示」
 *            路径对齐 /basic-support/data-product/publicity/**
 * 当前版本：   1.0
 * 开发信息：   Created by 郭旭东 2026-07-25
 * 修改记录：
 *   修改人：        郭旭东
 *   修改时间：      2026-07-25
 *   修改内容：      新增类型定义
 *   修改人：        郭旭东
 *   修改时间：      2026-09-14
 *   修改内容：      列表 VO 增加 canEndPublicity
 */

/**
 * 数据产品公示列表查询参数
 */
export interface ProductPublicityPageQuery {
  /** 数据产品名称（查询） */
  productName?: string;
  /** 数据产品标识码（查询） */
  prodNo?: string;
  /** 数据持有人（查询） */
  providerName?: string;
  /** 公示状态：0-公示中 1-异议处理中 2-已作废 3-已颁证 */
  status?: string;
  /** 当前页数 */
  pageNum?: number;
  /** 分页大小 */
  pageSize?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/**
 * 数据产品公示列表项
 */
export interface ProductPublicityListVo {
  /** 主键ID */
  publicityId?: number | string;
  /** 公示编号 */
  publicityNo?: string;
  /** 数据产品ID */
  prodId?: number | string;
  /** 登记审批记录ID */
  recordId?: number | string;
  /** 公示开始时间 */
  publicityStartAt?: string;
  /** 公示预计结束时间 */
  publicityEndAt?: string;
  /** 当前暂停开始时间 */
  pauseStartedAt?: string;
  /** 累计暂停秒数 */
  totalPausedSeconds?: number;
  /** 公示天数 */
  publicityDays?: number;
  /** 发布时间 */
  publishAt?: string;
  /** 公示状态：0-公示中 1-异议处理中 2-已作废 3-已颁证 */
  status?: string;
  /** 异议数 */
  objectionCount?: number;
  /** 待处理异议数 */
  unhandledCount?: number;
  /** 作废处理说明 */
  invalidReason?: string;
  /** 作废时间 */
  invalidTime?: string;
  /** 作废操作人 */
  invalidBy?: number | string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 数据持有人 */
  providerName?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 颁证时间 */
  certificateTime?: string;
  /** 有效期至 */
  expireDate?: string;
  /** 证书文件 OSS ID */
  certificateOssId?: number | string;
  /** 证书文件列表 */
  certificateOssIdList?: ProductPublicityCertificateFile[];
  /** 证书状态 */
  certificateStatus?: string;
  /** 登记审批状态 */
  registerApprovalStatus?: string;
  /** 提交时间 */
  submitTime?: string;
  /** 是否公示：0-否 1-是 */
  isPublish?: string | number;
  /** 是否可结束公示（操作列「结束公示」显隐，仅 true 展示） */
  canEndPublicity?: boolean;
  /** 审批流程记录 */
  approvalProgress?: ProductPublicityWorkflowProgress;
  /** 异议分组 */
  objectionGroups?: ProductPublicityObjectionGroupVo[];
}

/**
 * 数据产品公示列表响应
 */
export interface ProductPublicityListResult extends TableDataInfo<ProductPublicityListVo> {}

export interface ProductPublicityDetailRequest {
  /** 公示ID */
  publicityId: number | string;
}

export interface ProductPublicityWorkflowNode {
  /** 节点名称 */
  nodeName?: string;
  /** 节点编码 */
  nodeCode?: string;
  /** 完成/处理时间 */
  finishTime?: string;
  /** 节点状态：字典 wf_task_status */
  status?: string;
  /** 节点状态文案 */
  statusText?: string;
}

export interface ProductPublicityCertificateFile {
  /** OSS对象ID */
  ossId?: number | string;
  /** 文件名称 */
  fileName?: string;
  /** 文件预览地址 */
  fileUrl?: string;
  /** 部分接口可能返回的通用地址字段 */
  url?: string;
}

export interface ProductPublicityWorkflowProgress {
  /** 流程实例ID */
  instanceId?: number | string;
  /** 流程状态 */
  flowStatus?: string;
  /** 流程状态文案 */
  flowText?: string;
  /** 流程节点 */
  nodes?: ProductPublicityWorkflowNode[];
}

export interface ProductPublicityObjectionVo {
  /** 异议ID */
  objectionId?: number | string;
  /** 公示ID */
  publicityId?: number | string;
  /** 异议提出人用户ID */
  objectorUserId?: number | string;
  /** 异议人/组织名称 */
  objectorName?: string;
  /** 联系电话 */
  contactPhone?: string;
  /** 异议说明 */
  objectionContent?: string;
  /** 证明材料OSS ID */
  evidenceOssIds?: string;
  /** 证明材料文件列表 */
  evidenceOssIdsList?: ProductPublicityObjectionFileVo[];
  /** 处理状态 */
  handleStatus?: string;
  /** 处理说明 */
  handleOpinion?: string;
  /** 提交时间 */
  submitTime?: string;
  /** 处理时间 */
  handleTime?: string;
  /** 处理人用户ID */
  handleBy?: number | string;
  /** 处理人名称 */
  handleByName?: string;
  /** 数据产品ID */
  prodId?: number | string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 数据持有人 */
  providerName?: string;
  /** 产品登记提交时间 */
  productSubmitTime?: string;
}

export interface ProductPublicityObjectionFileVo {
  /** OSS对象ID */
  ossId?: number | string;
  /** 文件名称 */
  fileName?: string;
  /** 文件预览地址 */
  fileUrl?: string;
}

export interface ProductPublicityObjectionGroupVo {
  /** 处理状态 */
  handleStatus?: string;
  /** 处理说明 */
  handleOpinion?: string;
  /** 处理时间 */
  handleTime?: string;
  /** 处理人用户ID */
  handleBy?: number | string;
  /** 处理人名称 */
  handleByName?: string;
  /** 异议列表 */
  objections?: ProductPublicityObjectionVo[];
}

export interface ProductPublicityDetailResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 详情数据 */
  data?: ProductPublicityListVo;
}

export interface ProductPublicityObjectionPageQuery {
  /** 公示ID */
  publicityId?: number | string;
  /** 处理状态：SUBMITTED/INVALID/VALID/WITHDRAWN */
  handleStatus?: string;
  /** 当前页数 */
  pageNum?: number;
  /** 分页大小 */
  pageSize?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

export interface ProductPublicityObjectionListResult extends TableDataInfo<ProductPublicityObjectionVo> {}

export interface ProductPublicityObjectionDetailRequest {
  /** 异议ID */
  objectionId: number | string;
}

export interface ProductPublicityObjectionDetailResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 详情数据 */
  data?: ProductPublicityObjectionVo;
}

export interface ProductPublicityHandleBody {
  /** 异议ID集合 */
  objectionIds: Array<number | string>;
  /** 处理结果：INVALID-已审定（无效） VALID-已审定（有效） */
  handleStatus: 'INVALID' | 'VALID';
  /** 处理说明 */
  handleOpinion: string;
}

export interface ProductPublicityOperateResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  data?: null;
}

/**
 * 页面查询表单绑定参数
 */
export interface ProductPublicityFormQuery {
  /** 数据产品名称 */
  productName: string;
  /** 产品编码 */
  productCode: string;
  /** 持有方 */
  holderName: string;
  /** 公示状态 */
  status: string;
  /** 当前页数 */
  pageNum: number;
  /** 分页大小 */
  pageSize: number;
}

/**
 * 公示状态样式映射
 */
export const PRODUCT_PUBLICITY_STATUS_CLASS_MAP: Record<string, string> = {
  '0': 'public',
  '1': 'processing',
  '2': 'invalid',
  '3': 'rejected'
};
