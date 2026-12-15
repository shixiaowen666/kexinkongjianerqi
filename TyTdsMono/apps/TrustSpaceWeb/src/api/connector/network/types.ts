/**
 * 标题：         连接器组网 - 路由节点上报类型定义
 * 功能：         路由节点上报列表查询参数与返回体
 * 说明：         对应 /routeNodeReport/list 接口
 * 当前版本：     1.0
 * 创建信息：     Created by 曹奇虎 on 2026-08-10
 */

/** 查询参数 */
export interface Request {
  /**
   * 连接器标识 / 节点 ID（模糊）
   */
  connectorIdentifier?: string;
  /**
   * 连接器名称（模糊）
   */
  connectorName?: string;
  /**
   * 排序的方向desc或者asc
   */
  isAsc?: string;
  /**
   * 排序列
   */
  orderByColumn?: string;
  /**
   * 当前页数
   */
  pageNum?: number;
  /**
   * 分页大小
   */
  pageSize?: number;
  [property: string]: any;
}

/** 列表响应 */
export interface Response {
  /**
   * 消息状态码
   */
  code?: number;
  /**
   * 消息内容
   */
  msg?: string;
  /**
   * 列表数据
   */
  rows?: BasicRouteNodeReportListVo[];
  /**
   * 总记录数
   */
  total?: number;
  [property: string]: any;
}

/**
 * 连接器组网（路由节点上报）列表 VO
 */
export interface BasicRouteNodeReportListVo {
  /**
   * IP 分配时间
   */
  allocateTime?: string;
  /**
   * 连接器标识（上报 node_id，对应连接器 identity_id）
   */
  connectorIdentifier?: string;
  /**
   * 连接器名称（关联 basic_conn_connector）
   */
  connectorName?: string;
  id?: number;
  /**
   * IP 地址（虚拟 IP）
   */
  ip?: string;
  /**
   * 出口 IP 地址（Mesh 出口 IP）
   */
  outboundIp?: string;
  [property: string]: any;
}
