/**
 * 标题：     index.ts
 * 功能：     交易后台管理-订单管理API接口
 * 说明：     包含订单列表查询、详情查询、审核等功能
 * 当前版本：  1.0
 * 开发信息：  Created by 李杰 2026-06-11
 * 修改记录：
 * 修改人：   李杰
 *   - 2026-07-05：根据OpenAPI文档完善类型定义，修正字段映射，新增数组参数序列化配置
 * 修改人：   姚磊
 *   - 2026-10-19：详情接口支持服务费审批详情 传 auditId
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 订单合约视图对象
 */
export interface TraderOrderContractVo {
  /** 主键ID */
  id?: number;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 合约标识 */
  contractNo?: string;
  /** 合约名称 */
  contractName?: string;
  /** 合约文件 */
  contractFile?: string;
  /** 合约JSON字符串 */
  contractJson?: string;
  /** 签署时间 */
  signTime?: string;
  /** 有效期开始时间 */
  validStartTime?: string;
  /** 有效期结束时间 */
  validEndTime?: string;
  [property: string]: any;
}

/**
 * 订单合同视图对象
 */
export interface TraderOrderAgreementVo {
  /** 主键ID */
  id?: number;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 合同编号 */
  agreementNo?: string;
  /** 合同名称 */
  agreementName?: string;
  /** 合同金额 */
  agreementAmount?: number;
  /** 买方签订时间 */
  buyerSignTime?: string;
  /** 卖方签订时间 */
  sellerSignTime?: string;
  /** 有效期开始时间 */
  validStartTime?: string;
  /** 有效期结束时间 */
  validEndTime?: string;
  /** 买方合同文件URL */
  buyerAgreementUrl?: string;
  /** 卖方合同文件URL */
  sellerAgreementUrl?: string;
  /** 合同签署方式：1线上，2线下 */
  signType?: string;
  /** 合同模板编号 */
  contractTemplateNo?: string;
  /** 合同状态：0待签定；1已签订；2已归档； */
  status?: string;
  [property: string]: any;
}

/**
 * 订单文件凭证视图对象
 */
export interface TraderOrderFileVo {
  /** 主键ID */
  id?: number;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 文件类型 */
  fileType?: string;
  /** 文件名称 */
  fileName?: string;
  /** 文件URL */
  fileUrl?: string;
  /** OSS对象存储主键 */
  ossId?: number;
  /** 文件原始名称 */
  originalName?: string;
  /** 文件后缀名 */
  fileSuffix?: string;
  /** 文件大小（字节） */
  fileSize?: number;
  /** 文件版本号 */
  version?: number;
  /** 是否当前版本：0-历史版本；1-当前版本 */
  isCurrent?: string;
  /** 备注 */
  remark?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  [property: string]: any;
}

/**
 * 审核单据视图对象
 */
export interface AuditBillVo {
  /** 是否能审核判断依据 */
  canAudit?: boolean;
  /** 是否可重新提交 */
  canSubmit?: boolean;
  /** 当前任务id */
  currentTaskId?: string | null;
  /** 当前节点名称 */
  currentNodeName?: string | null;
  /** 审核任务id */
  id?: string;
  /** 审核单号 */
  auditNo?: string;
  /** 订单ID */
  orderId?: string;
  /** 订单号 */
  orderNo?: string;
  /** 审批类型：CONTRACT合同；SERVICE_FEE服务费；VOUCHER凭证 */
  type?: string;
  /** 审批类型名称 */
  typeName?: string;
  /** 版本 */
  version?: number;
  /** 状态 */
  status?: string;
  /** 是否当前有效轮次：0否；1是 */
  isCurrent?: string;
  /** 流程编码 */
  flowCode?: string;
  /** 实例ID */
  instanceId?: string;
  /** 业务关联ID */
  bizRefId?: string;
  /** 备注 */
  remark?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

/**
 * 交易订单视图对象
 */
export interface TraderOrderVo {
  /** 主键ID */
  orderId?: number;
  /** 订单号 */
  orderNo?: string;
  /** 产品ID */
  productId?: number;
  /** 产品编号 */
  productNo?: string;
  /** 产品名称 */
  productName?: string;
  /** 买家ID */
  buyerId?: number;
  /** 买家名称(可能为企业名称或个人姓名) */
  buyerName?: string;
  /** 卖方主体身份标识 */
  sellerCompanyNo?: string;
  /** 卖方主体名称（可能为企业名称或个人姓名） */
  sellerCompanyName?: string;
  /** 卖方主体类型：0个人,1企业 */
  sellerCompanyType?: string;
  /** 订单金额 */
  totalAmount?: number;
  /** 使用目的及方式 */
  usage?: string;
  /** 货币，默认CNY */
  currency?: string;
  /** 订单状态(0待审核) */
  orderStatus?: number;
  /** 订单状态文本 */
  orderStatusText?: string;
  /** 交付方式 */
  deliveryMethod?: number;
  /** 交付方式文本 */
  deliveryMethodText?: string;
  /** 订单类型：1-正式订单，2-体验订单（字典 orderType） */
  orderType?: string | number;
  /** 行业分类code */
  industryCatCode?: string;
  /** 行业名称 */
  industryCatName?: string;
  /** 买方连接器标识 */
  buyerConnNo?: string;
  /** 卖方连接器标识 */
  sellerConnNo?: string;
  /** 上架时间 */
  upTime?: string;
  /** 有效期开始时间 */
  validStartTime?: string;
  /** 有效期结束时间 */
  validEndTime?: string;
  /** 备注 */
  remark?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 数量 */
  quantity?: number;
  /** 电子合约信息 */
  traderOrderContractVo?: TraderOrderContractVo;
  /** 电子合同信息 */
  traderOrderAgreementVo?: TraderOrderAgreementVo;
  /** 合同签署方式：'1'线上签署，'2'线下签署 */
  signType?: string;
  /** 费用支付凭证 */
  traderOrderFileVoList?: TraderOrderFileVo[];
  /** 买方服务费金额 */
  buyerFeeAmount?: number;
  /** 卖方服务费金额 */
  sellerFeeAmount?: number;
  /** 订单审核列表 */
  auditBills?: AuditBillVo[];
  [property: string]: any;
}

export interface TraderOrderListResponse {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 列表数据 */
  rows?: TraderOrderVo[];
  /** 总记录数 */
  total?: number;
  [property: string]: any;
}

export interface TraderOrderDetailResponse {
  /** 消息状态码 */
  code?: number;
  /** 数据对象 */
  data?: TraderOrderVo;
  /** 消息内容 */
  msg?: string;
  [property: string]: any;
}

/**
 * 查询订单列表（平台方）
 * @param query 查询条件
 * @description 平台方查看订单列表，通过 client-role 请求头标识平台方身份
 */
export const listDataTradeOrder = (query?: Record<string, any>): AxiosPromise<TraderOrderVo[]> => {
  return request({
    url: '/data-trade/traderOrder/list',
    method: 'get',
    params: query,
    paramsSerializer: {
      indexes: null
    }
  });
};

/**
 * 查询订单详情（平台方）
 * @param id 订单主键
 * @param params 可选查询参数。订单审核服务费详情传 auditId
 * @description 平台方查看订单详情，通过 client-role 请求头标识平台方身份
 */
export const getDataTradeOrder = (id: string | number, params?: Record<string, string | number>): AxiosPromise<TraderOrderVo> => {
  return request({
    url: `/data-trade/traderOrder/${id}`,
    method: 'get',
    params
  });
};

/**
 * 审核订单
 * @param data 审核数据，后端字段未确定前暂用宽松结构
 */
export const auditDataTradeOrder = (data: Record<string, any>) => {
  return request({
    url: '/dataTrade/order/audit',
    method: 'put',
    data
  });
};
