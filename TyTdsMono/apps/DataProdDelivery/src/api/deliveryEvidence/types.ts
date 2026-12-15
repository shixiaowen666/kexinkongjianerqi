/**
 * 标题：      api/deliveryEvidence/types.ts
 * 功能：      交付存证 类型定义
 * 说明：      对齐 Apifox：EvDepositOrderListVo / EvDepositOrderVo
 * 当前版本：  2.0
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-06
 * 修改内容：      按原型补充列表查询与 VO 类型
 * 修改人：        郭旭东
 * 修改时间：      2026-08-21
 * 修改内容：      联调真实接口，字段对齐 depositOrder
 */

/** 存证状态（字典 ev_cert_status）：1 处理中 / 2 已上链 / 3 失败 */
export type EvCertStatus = '1' | '2' | '3' | string;

/** 列表查询入参（GET /data-delivery/depositOrder/queryList） */
export interface DeliveryEvidenceQuery {
  /** 存证订单主键 */
  evOrderId?: string | number;
  /** 订单 ID */
  orderId?: string;
  /** 商品名称 */
  productName?: string;
  /** 卖方公司名称 */
  sellerCompanyName?: string;
  /** 买方姓名 */
  buyerName?: string;
  /** 行业分类 */
  industryCatCode?: string;
  industryCatName?: string;
  /** 数字合约标识 */
  contractNo?: string;
  /** 交付方式：01 文件 / 02 数据流 / 03 API */
  deliveryMethod?: string;
  /** 存证状态 */
  evCertStatus?: EvCertStatus | '';
  chainTime?: string;
  /** 上链/联合哈希 */
  chainHash?: string;
  dataHash?: string;
  blockNumber?: number;
  remark?: string;
  /** 存证阶段，字典 notary_flow_phase */
  curPhaseNo?: string;
  evOrderLogId?: string | number;
  /** 存证凭证号 */
  certNo?: string;
  beginCreateTime?: string;
  endCreateTime?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 交付存证列表 VO（EvDepositOrderListVo） */
export interface DeliveryEvidenceVO {
  /** 主键（雪花 ID，前端用 string 防精度丢失） */
  evOrderId: string;
  /** 订单 ID */
  orderId?: string;
  /** 商品名称 */
  productName?: string;
  /** 卖方公司名称 */
  sellerCompanyName?: string;
  /** 买方姓名 */
  buyerName?: string;
  industryCatCode?: string;
  industryCatName?: string;
  /** 数字合约标识 */
  contractNo?: string;
  /** 交付方式 code */
  deliveryMethod?: string;
  /** 存证状态 1/2/3 */
  evCertStatus?: EvCertStatus;
  /** 上链时间 */
  chainTime?: string;
  /** 联合哈希 / 上链哈希 */
  chainHash?: string;
  blockNumber?: number | string;
  remark?: string;
  /** 存证阶段 code */
  curPhaseNo?: string;
  /** 当前存证日志 id */
  evOrderLogId?: string;
  /** 存证凭证号 */
  certNo?: string;
}

/** 存证详情 VO（EvDepositOrderVo） */
export interface DeliveryEvidenceDetailVO {
  evOrderId: string;
  orderId?: string;
  evCertStatus?: EvCertStatus;
  chainTime?: string;
  chainHash?: string;
  /** 数据哈希（可能为 JSON 字符串） */
  dataHash?: string;
  /** 上链原始 JSON（部分环境会在详情中返回） */
  chainJson?: string;
  blockNumber?: number | string;
  remark?: string;
  curPhaseNo?: string;
  evOrderLogId?: string;
}

/** 分页列表返回 */
export interface DeliveryEvidenceListResult {
  code?: number;
  msg?: string;
  total: number;
  rows: DeliveryEvidenceVO[];
}

/** 详情接口返回 */
export interface DeliveryEvidenceDetailResult {
  code?: number;
  msg?: string;
  data: DeliveryEvidenceDetailVO;
}

/** 哈希核验返回 */
export interface DeliveryEvidenceHashCheckResult {
  code?: number;
  msg?: string;
  data: boolean;
}
