/** 业务操作日志存证返回对象 */
export interface EvDepositBizLogVo {
  /** 日志存证主键 */
  evLogId?: number;
  /** 租户ID */
  tenantId?: string;
  /** 关联主存证编号 */
  certNo?: string;
  /** 业务ID */
  businessId?: string;
  /** 关联对象 */
  businessName?: string;
  /** 对象类型(字典ev_object_type)：1 数据资源、2 数据产品、3 连接器、4 用户 */
  evObjectType?: string;
  /** 操作类型(字典ev_cert_type)：1 首次登记，2 变更登记，3 注销登记，4 上架登记，5 下架登记，6 注册，7 更新，8 注销 */
  evCertType?: string;
  /** 存证状态：1 存证处理中，2 已上链存证，3 存证失败 */
  evCertStatus?: string;
  /** 业务节点名称(字典node_name)：合同生产、签订、解除、产品上架、产品登记 */
  nodeName?: string;
  /** 操作人 */
  operator?: string;
  /** 操作人用户ID */
  operatorUserId?: number;
  /** 操作详情内容 */
  operateContent?: string;
  /** 存证JSON */
  chainJson?: string;
  /** 本条阶段日志单独上链哈希 */
  chainHash?: string;
  /** 整体上链完成时间 */
  chainTime?: string;
  /** 创建时间 */
  createTime?: string;
  /** 区块高度 */
  blockNumber?: string | number;
}

/** 业务操作日志存证分页查询参数 */
export interface EvDepositBizLogPageQuery {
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
  /** 日志存证主键 */
  evLogId?: number;
  /** 租户ID */
  tenantId?: string;
  /** 关联主存证编号 */
  certNo?: string;
  /** 业务ID */
  businessId?: string;
  /** 关联对象 */
  businessName?: string;
  /** 对象类型(字典ev_object_type)：1 数据资源、2 数据产品、3 连接器、4 用户 */
  evObjectType?: string;
  /** 操作类型(字典ev_cert_type)：1 首次登记，2 变更登记，3 注销登记，4 上架登记，5 下架登记，6 注册，7 更新，8 注销 */
  evCertType?: string;
  /** 存证状态：1 存证处理中，2 已上链存证，3 存证失败 */
  evCertStatus?: string;
  /** 业务节点名称(字典node_name)：合同生产、签订、解除、产品上架、产品登记 */
  nodeName?: string;
  /** 操作人 */
  operator?: string;
  /** 操作人用户ID */
  operatorUserId?: number;
  /** 操作详情内容 */
  operateContent?: string;
  /** 存证JSON */
  chainJson?: string;
  /** 本条阶段日志单独上链哈希 */
  chainHash?: string;
  /** 整体上链完成时间 */
  chainTime?: string;
  /** 逻辑删除：0 正常，1 删除 */
  delFlag?: string;
  /** 操作时间起始值 */
  beginCreateTime?: string;
  /** 操作时间结束值 */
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

/** 业务操作日志存证分页查询响应 */
export interface EvDepositBizLogPageResult {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: EvDepositBizLogVo[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
}

/** 业务操作日志存证详情请求参数 */
export interface EvDepositBizLogDetailRequest {
  /** 日志存证主键 */
  evLogId: string | number;
}

/** 业务操作日志存证详情响应 */
export interface EvDepositBizLogDetailResult {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 详情数据 */
  data?: EvDepositBizLogVo;
}
