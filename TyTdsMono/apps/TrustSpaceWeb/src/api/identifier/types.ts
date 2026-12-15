/** 标识解析类型 */
export type IdentifierResolveType =
  | 'BASIC_SUPPORT'
  | 'DATA_CIRCULATION'
  | 'CONNECTOR'
  | 'DATA_PRODUCT'
  | 'DATA_RESOURCE';

/** 标识解析返回 data 内层对象（按 type 不同结构不同） */
export type IdentifierResolvePayload = Record<string, any>;

/** 标识解析结果 */
export interface IdentifierResolveVo {
  /** 类型：功能节点 / 业务节点 / 连接器 / 数据产品 / 数据资源 */
  type?: IdentifierResolveType | string;
  /** 对应类型的业务数据 */
  data?: IdentifierResolvePayload;
}
