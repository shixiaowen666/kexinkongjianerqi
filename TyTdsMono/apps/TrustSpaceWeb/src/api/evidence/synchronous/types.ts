/** 存证同步协同记录返回对象 */
export interface EvDepositSyncVo {
  /** 存证同步主键 */
  evSyncId?: number;
  /** 租户ID */
  tenantId?: string;
  /** 关联ev_deposit_main存证编号 */
  certNo?: string;
  /** 业务ID */
  businessId?: string;
  /** 关联对象 */
  relatedObject?: string;
  /** 对象类型 */
  evObjectType?: string;
  /** 来源模块 */
  evSourceModule?: string;
  /** 存证类型 */
  evCertType?: string;
  /** 本次同步对应的链哈希 */
  chainHash?: string;
  /** 同步完成时间 */
  syncTime?: string;
  /** 同步状态：0 待同步，1 已同步，2 同步失败 */
  evSyncStatus?: string;
  /** 同步目标机构：公证处、司法节点、联盟节点 */
  syncTarget?: string;
  /** 同步失败原因 */
  failReason?: string;
  /** 已重试次数 */
  retryTimes?: number;
}

/** 存证同步协同记录分页查询参数 */
export interface EvDepositSyncPageQuery {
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
  /** 存证同步主键 */
  evSyncId?: number;
  /** 租户ID */
  tenantId?: string;
  /** 关联ev_deposit_main存证编号 */
  certNo?: string;
  /** 业务ID */
  businessId?: string;
  /** 关联对象 */
  relatedObject?: string;
  /** 对象类型 */
  evObjectType?: string;
  /** 来源模块 */
  evSourceModule?: string;
  /** 存证类型 */
  evCertType?: string;
  /** 本次同步对应的链哈希 */
  chainHash?: string;
  /** 开始同步时间 */
  beginSyncTime?: string;
  /** 结束同步时间 */
  endSyncTime?: string;
  /** 同步状态：0 待同步，1 已同步，2 同步失败 */
  evSyncStatus?: string;
  /** 同步目标机构：公证处、司法节点、联盟节点 */
  syncTarget?: string;
  /** 同步失败原因 */
  failReason?: string;
  /** 已重试次数 */
  retryTimes?: number;
  /** 逻辑删除：0 正常，1 删除 */
  delFlag?: string;
  /** 创建时间起始值 */
  beginCreateTime?: string;
  /** 创建时间结束值 */
  endCreateTime?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/** 存证同步协同记录分页查询响应 */
export interface EvDepositSyncPageResult {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: EvDepositSyncVo[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 待处理阶段数量 */
  pendingCount?: number;
  /** 交付中阶段数量 */
  deliveringCount?: number;
  /** 已交付阶段数量 */
  deliveredCount?: number;
  /** 失败阶段数量 */
  failedCount?: number;
  /** 阶段统计总数 */
  totalCount?: number;
}
