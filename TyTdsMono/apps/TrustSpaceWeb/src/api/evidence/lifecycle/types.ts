/** 存证全生命周期返回对象 */
export interface EvDepositMainVo {
  /** 存证主键 */
  evId?: number;
  /** 租户ID */
  tenantId?: string;
  /** 关联业务ID(数据资源/数据产品/连接器/用户ID) */
  businessId?: string;
  /** 关联业务名称(数据资源/数据产品/连接器/用户) */
  businessName?: string;
  /** 全局唯一存证编号 */
  certNo?: string;
  /** 关联底层公证实例flow_id */
  flowId?: string;
  /** 对象类型(字典ev_object_type) */
  evObjectType?: string;
  /** 来源标注 */
  evSource?: string;
  /** 存证类型(字典ev_cert_type) */
  evCertType?: string;
  /** 操作人账号 */
  operator?: string;
  /** 操作人系统用户ID */
  operatorUserId?: number;
  /** 整体存证上链哈希 */
  chainHash?: string;
  /** 存证证据哈希值 */
  chainJson?: string;
  /** 上链交易内容返回值哈希 */
  dataHash?: string;
  /** 区块高度 */
  blockNumber?: string;
  /** 存证有效期开始时间 */
  certStartTime?: string;
  /** 存证有效期截止时间 */
  certValidTime?: string;
  /** 存证有效期状态 */
  certValid?: string;
  /** 存证状态 */
  evCertStatus?: string;
  /** 审核状态 */
  status?: string;
  /** 整体上链完成时间 */
  chainTime?: string;
  /** 备注 */
  remark?: string;
}

/** 存证全生命周期分页查询参数 */
export interface EvDepositMainPageQuery {
  /** 关联业务ID(数据资源/数据产品/连接器/用户ID) */
  businessId?: string;
  /** 关联业务名称(数据资源/数据产品/连接器/用户) */
  businessName?: string;
  /** 存证类型(字典ev_cert_type) */
  evCertType?: string;
  /** 全局唯一存证编号 */
  certNo?: string;
  /** 对象类型(字典ev_object_type) */
  evObjectType?: string;
  /** 操作人账号 */
  operator?: string;
  /** 存证状态：1 存证处理中，2 已上链存证，3 存证失败 */
  evCertStatus?: string;
  /** 来源行业分类 */
  evSource?: string;
  /** 开始上链时间 */
  beginChainTime?: string;
  /** 结束上链时间 */
  endChainTime?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
}

/** 存证全生命周期分页查询响应 */
export interface EvDepositMainPageResult {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: EvDepositMainVo[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
}

/** 存证全生命周期详情请求参数 */
export interface EvDepositMainDetailRequest {
  /** 关联业务主键 */
  evId: string | number;
}

/** 存证全生命周期详情响应 */
export interface EvDepositMainDetailResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 详情数据 */
  data?: EvDepositMainVo;
}

/** 存证操作响应 */
export interface EvDepositMainActionResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 操作结果 */
  data?: boolean;
}

/** 存证检索与分析统计信息查询参数 */
export interface EvDepositStatInfoQuery {
  /** 自定义开始时间 yyyy-MM-dd */
  startDate?: string;
  /** 自定义结束时间 yyyy-MM-dd */
  endDate?: string;
}

/** 名称数值项 */
export interface NameValueItem {
  /** 名称 */
  name?: string;
  /** 数值 */
  value?: number;
}

/** 存证检索与分析统计信息 */
export interface EvDepositStatVo {
  /** 存证总量 */
  evDepositTotal?: number;
  /** 有效存证 */
  successEvCount?: number;
  /** 失败存证 */
  failedEvCount?: number;
  /** 本月新增 */
  newEvCount?: number;
  /** 统计类型分布 */
  evCertTypeList?: NameValueItem[];
  /** 存证状态占比 */
  evCertStatusList?: NameValueItem[];
  /** 近6月存证新增趋势 */
  evCertTrendList?: NameValueItem[];
}

/** 存证检索与分析统计信息响应 */
export interface EvDepositStatInfoResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 统计信息 */
  data?: EvDepositStatVo;
}
