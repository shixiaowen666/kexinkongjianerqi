/*
 * 标题：      orderAudit/index.ts
 * 功能：      订单审核 API（平台方）
 * 当前版本：   1.0
 * 开发信息：   Created by 李杰 on 2026-07-18
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-18：创建订单审核API接口定义
 *   - 2026-07-18：新增财务审核、管理员审核、合同审核接口
 *   - 2026-07-18：财务审核和管理员审核已在详情页完成前端集成
 *   - 2026-07-18：新增服务费调整接口
 *   - 2026-07-24：根据最新OpenAPI统一审核接口参数结构（auditId + taskId）
 */
import request from '@/utils/request';
import type { TraderOrderVo } from '@/api/dataTrade/order';
import type { OrderIndependentBatchAuditHandleBo } from './type';

export type { OrderIndependentBatchAuditHandleBo } from './type';

/**
 * 审核通用参数（v3工作流版本）
 * @description 所有审核接口统一使用该参数结构
 */
export interface AuditApproveParams {
  /** 审核单据ID（对应 auditBills[].id） */
  auditId: string;
  /** 当前任务ID（对应 auditBills[].currentTaskId） */
  taskId: string;
  /** 审批意见（可选） */
  message?: string;
}

/**
 * 审核驳回参数（v3工作流版本）
 * @description 所有审核驳回接口统一使用该参数结构
 */
export interface AuditRejectParams {
  /** 审核单据ID（对应 auditBills[].id） */
  auditId: string;
  /** 当前任务ID（对应 auditBills[].currentTaskId） */
  taskId: string;
  /** 驳回原因（必填） */
  message: string;
}

/**
 * 订单审核通过（统一接口）
 * @description 适用于所有类型的审核（合同、服务费、凭证等）
 * @param params 审核参数
 * @returns Promise<void>
 */
export const approveAudit = (params: AuditApproveParams) => {
  return request<void>({
    url: '/data-trade/orderAudit/contract/approve',
    method: 'post',
    data: params
  });
};

/**
 * 订单审核驳回（统一接口）
 * @description 适用于所有类型的审核（合同、服务费、凭证等）
 * @param params 审核参数
 * @returns Promise<void>
 */
export const rejectAudit = (params: AuditRejectParams) => {
  return request<void>({
    url: '/data-trade/orderAudit/contract/reject',
    method: 'post',
    data: params
  });
};

// ===== 以下为旧版接口定义，保留用于兼容性（标记为废弃） =====

/**
 * @deprecated 请使用统一的 approveAudit 接口
 * 合同审核参数
 */
export interface ContractAuditParams {
  /** 订单ID（字符串格式避免精度丢失） */
  orderId: string;
  /** 审核备注 */
  auditRemark?: string;
  /** 是否通过（字符串格式：'true'或'false'） */
  approved: string;
}

/**
 * @deprecated 请使用统一的 approveAudit 接口
 * 财务审核凭证参数
 */
export interface FinanceAuditParams {
  /** 订单ID（字符串格式避免精度丢失） */
  orderId: string;
  /** 是否通过（字符串格式：'true'或'false'） */
  approved: string;
}

/**
 * @deprecated 请使用统一的 approveAudit 接口
 * 管理员审核凭证参数
 */
export interface AdminAuditParams {
  /** 订单ID（字符串格式避免精度丢失） */
  orderId: string;
  /** 是否通过（字符串格式：'true'或'false'） */
  approved: string;
}

/**
 * @deprecated 请使用统一的 approveAudit 接口
 * 合同审核（平台管理员）
 * @description 对订单的合同进行审核（状态3-合同审核中）
 * @param params 审核参数
 * @returns Promise<void>
 */
export const auditContract = (params: ContractAuditParams) => {
  return request<void>({
    url: '/data-trade/traderOrder/contractAudit',
    method: 'post',
    data: params
  });
};

/**
 * @deprecated 请使用统一的 approveAudit 接口
 * 财务审核凭证（平台财务）
 * @description 对订单的支付凭证进行财务审核（状态6-财务审核凭证中）
 * @param params 审核参数（不包含auditRemark）
 * @returns Promise<void>
 */
export const auditFinance = (params: FinanceAuditParams) => {
  return request<void>({
    url: '/data-trade/traderOrder/financeAudit',
    method: 'post',
    data: params
  });
};

/**
 * @deprecated 请使用统一的 approveAudit 接口
 * 管理员审核凭证（平台管理员）
 * @description 对订单的支付凭证进行管理员审核（状态7-管理员审核凭证中）
 * @param params 审核参数（不包含auditRemark）
 * @returns Promise<void>
 */
export const auditAdmin = (params: AdminAuditParams) => {
  return request<void>({
    url: '/data-trade/traderOrder/adminAudit',
    method: 'post',
    data: params
  });
};

/**
 * 账单服务费调整参数（预付款/按量计费）
 */
export interface BillServiceFeeAdjustBo {
  /** 账单ID */
  billId: number;
  /** 服务费类型：1-按比例，2-自定义金额 */
  feeType: string;
  /** 买方服务费金额 */
  buyerFeeAmount: number;
  /** 卖方服务费金额 */
  sellerFeeAmount: number;
  /** 买方服务费比例（按比例时必填） */
  buyerFeeProportion?: number;
  /** 卖方服务费比例（按比例时必填） */
  sellerFeeProportion?: number;
  /** 备注 */
  remark?: string;
}

/**
 * 提交账单服务费调整（预付款/按量计费）
 * @description 仅待支付且无凭证时可提交；写待生效配置并立刻发起 billServiceFeeAudit
 * @param params 调整参数
 * @returns Promise<void>
 */
export const adjustBillServiceFee = (params: BillServiceFeeAdjustBo) => {
  return request<void>({
    url: '/data-trade/datatrade/billServiceFee/adjust',
    method: 'post',
    data: params
  });
};

/**
 * 调整服务费参数（全款订单）
 */
export interface AdjustServiceFeeParams {
  /** 订单ID（字符串格式避免精度丢失） */
  orderId: string;
  /** 账期ID（预付款/按量计费时必填） */
  billingPeriodId?: string;
  /** 服务费类型：1-比例，2-固定金额 */
  feeType: string;
  /** 买方服务费比例（百分比，feeType=1时必填） */
  buyerFeeProportion?: number;
  /** 卖方服务费比例（百分比，feeType=1时必填） */
  sellerFeeProportion?: number;
  /** 买方服务费金额（feeType=2时必填） */
  buyerFeeAmount?: number;
  /** 卖方服务费金额（feeType=2时必填） */
  sellerFeeAmount?: number;
  /** 是否调整汇率 */
  adjustExchangeRate: boolean;
  /** 备注 */
  remark?: string;
}

/**
 * 账单选项视图对象（账期下拉）
 */
export interface BillServiceFeeBillOptionVo {
  /** 账单ID */
  billId: number;
  /** 账期（user_bill.bill_period），如：2026-07、2026-Q3 */
  billPeriod: string;
  /** 账单金额 */
  billAmount: number;
  /** 支付状态：0待支付；-3凭证驳回 等 */
  paymentStatus: string;
  /** 支付状态文案 */
  paymentStatusDesc: string;
}

/**
 * 按订单查询未传有效凭证的账单
 * @description 供服务费配置弹窗账期下拉：返回该订单下尚未存在任一当前有效凭证的账单
 * @param orderId 订单ID
 * @returns Promise<BillServiceFeeBillOptionVo[]>
 */
export const getBillsWithoutVoucher = (orderId: string | number) => {
  return request<BillServiceFeeBillOptionVo[]>({
    url: `/data-trade/datatrade/billServiceFee/order/${orderId}/billsWithoutVoucher`,
    method: 'get'
  });
};

/**
 * 调整服务费费率（平台管理员）
 * @description 平台管理员调整订单的服务费费率或固定金额
 * @param params 调整参数
 * @returns Promise<void>
 */
export const adjustServiceFee = (params: AdjustServiceFeeParams) => {
  return request<void>({
    url: '/data-trade/traderOrder/adjustRate',
    method: 'post',
    data: params
  });
};

/**
 * 订单审核单视图对象
 * @description 待审核列表返回的审批单对象（按独立审批单查询）
 */
export interface TraderOrderAuditBillVo {
  /** 当前登录人是否可审批（业务 waiting + 当前用户有待办） */
  canAudit?: boolean;
  /** 当前登录人是否可重新提交（draft + 创建人；back/cancel + 流程发起人 + 有待办） */
  canSubmit?: boolean;
  /** 当前用户待办任务 ID（canAudit/canSubmit 为 true 时有值，办理时传 workflow completeTask） */
  currentTaskId?: number;
  /** 当前审核节点名称（流程待办节点 nodeName） */
  currentNodeName?: string;
  /** 主键（Warm-Flow businessId） */
  id?: number;
  /** 审核单号（按 type 分段独立编号） */
  auditNo?: string;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 审批类型：CONTRACT合同；SERVICE_FEE服务费；VOUCHER凭证 */
  type?: string;
  /** 审批类型名称 */
  typeName?: string;
  /** 轮次版本（同订单同类型轮次，从1递增，驳回重提+1） */
  version?: number;
  /** 流程业务状态（wf_business_status） */
  status?: string;
  /** 是否当前有效轮次：0否；1是 */
  isCurrent?: string;
  /** Warm-Flow 流程定义编码 */
  flowCode?: string;
  /** Warm-Flow 流程实例ID（冗余） */
  instanceId?: number;
  /** 业务关联主键（如服务费草稿ID，可选） */
  bizRefId?: number;
  /** 备注/审批意见摘要 */
  remark?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 产品名称（关联订单字段） */
  productName?: string;
  /** 产品编号（关联订单字段） */
  productNo?: string;
  /** 提供方名称（关联订单字段） */
  sellerCompanyName?: string;
  /** 提供方标识（关联订单字段） */
  sellerCompanyNo?: string;
  /** 行业分类名称（关联订单字段） */
  industryCatName?: string;
  /** 行业分类编码（关联订单字段） */
  industryCatCode?: string;
  /** 数字合约标识（关联订单字段） */
  contractNo?: string;
  /** 交付方式（关联订单字段） */
  deliveryMethod?: string;
  /** 订单金额（关联订单字段） */
  totalAmount?: number;
  /** 买方服务费（关联订单字段） */
  buyerFeeAmount?: number;
  /** 卖方服务费（关联订单字段） */
  sellerFeeAmount?: number;
  /** 订单状态（关联订单字段） */
  orderStatus?: number;
}

/**
 * 待审核列表查询参数
 * @description 按独立审批单（CONTRACT / SERVICE_FEE / VOUCHER）查询
 */
export interface PendingAuditQuery {
  /** 审核单号 */
  auditNo?: string;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 审批类型：CONTRACT合同；SERVICE_FEE服务费；VOUCHER凭证 */
  type?: string;
  /** 产品名称/标识（关联订单筛选） */
  productKeyword?: string;
  /** 提供方名称/标识（关联订单筛选） */
  providerKeyword?: string;
  /** 使用方名称/标识（关联订单筛选） */
  buyerKeyword?: string;
  /** 交付方式（关联订单筛选） */
  deliveryMethod?: string;
  /** 订单类型（关联订单筛选） */
  orderType?: string;
  /** 订单状态（关联订单筛选） */
  orderStatus?: string;
  /** 付款方式（关联订单筛选） */
  paymentMethod?: string;
  /** 审核状态（审批单）waiting/finish/back/cancel */
  status?: string;
  /** 开始创建时间（审批单） */
  beginCreateTime?: string;
  /** 结束创建时间（审批单） */
  endCreateTime?: string;
  /** 行业分类编码（数组，多选） */
  industryCatCodes?: string[];
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序的方向desc或者asc */
  isAsc?: string;
}

/**
 * 待审核列表响应
 */
export interface PendingAuditListResponse {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: TraderOrderAuditBillVo[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
}

/**
 * 订单审核列表查询参数
 * @deprecated 旧版接口参数，建议使用 PendingAuditQuery
 */
export interface OrderAuditQuery {
  /** 订单号 */
  orderNo?: string;
  /** 产品名称/标识 */
  productKeyword?: string;
  /** 提供方/标识 */
  providerKeyword?: string;
  /** 订单状态 */
  orderStatus?: number;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 行业分类ID */
  industryCatCodes?: string[];
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序的方向desc或者asc */
  isAsc?: string;
  /** 开始创建时间 */
  beginCreateTime?: string;
  /** 结束创建时间 */
  endCreateTime?: string;
}

/**
 * 订单列表响应
 * @deprecated 旧版接口响应，建议使用 PendingAuditListResponse
 */
export interface OrderAuditListResponse {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: TraderOrderVo[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
}

/**
 * 获取待审核列表（平台方）
 * @description 按独立审批单（CONTRACT / SERVICE_FEE / VOUCHER）查询，仅返回当前登录人待办的审批单
 * @param query 查询参数
 * @returns Promise<PendingAuditListResponse>
 */
export const listPendingAudit = (query?: PendingAuditQuery) => {
  return request<PendingAuditListResponse>({
    url: '/data-trade/traderOrder/list/pendingAudit',
    method: 'get',
    params: query,
    paramsSerializer: {
      indexes: null // 数组参数不使用索引，格式: industryCatCodes=1&industryCatCodes=2
    }
  });
};

/**
 * 获取订单审核列表（平台方）
 * @deprecated 请使用 listPendingAudit 接口
 * @description 查询待审核的订单列表，使用 client-role: PlatformAdmin 请求头
 * @param query 查询参数
 * @returns Promise<OrderAuditListResponse>
 */
export const listOrderAudit = (query?: OrderAuditQuery) => {
  return request<OrderAuditListResponse>({
    url: '/data-trade/traderOrder/list/pendingAudit',
    method: 'get',
    params: query,
    paramsSerializer: {
      indexes: null // 数组参数不使用索引，格式: industryCatCodes=1&industryCatCodes=2
    }
  });
};

/**
 * 订单服务费视图对象
 */
export interface TraderOrderServiceFeeVo {
  /** 主键ID */
  id?: number;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 买方服务费金额 */
  buyerFeeAmount?: number;
  /** 卖方服务费金额 */
  sellerFeeAmount?: number;
  /** 买方服务费比例 */
  buyerFeeProportion?: number;
  /** 卖方服务费比例 */
  sellerFeeProportion?: number;
  /** 服务费收取类型：1按照比例；2自定义金额； */
  feeType?: string;
  /** 收取方式文案：按比例收 / 自定义金额 */
  feeTypeName?: string;
  /** 总服务费（买方 + 卖方） */
  totalFeeAmount?: number;
  /** 版本号 */
  version?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

/**
 * 订单流程记录视图对象
 */
export interface TraderOrderWorkflowVo {
  /** 主键ID */
  id?: number;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 订单状态 */
  status?: number;
  /** 状态名称 */
  statusName?: string;
  /** 操作人ID */
  operatorId?: number;
  /** 操作人姓名 */
  operatorName?: string;
  /** 操作人昵称 */
  operatorNickName?: string;
  /** 操作人角色 */
  operatorRole?: string;
  /** 操作 */
  operator?: string;
  /** 创建时间 */
  createTime?: string;
  /** 审批意见 */
  remark?: string;
}

/**
 * 订单详情视图对象（扩展）
 */
export interface TraderOrderDetailVo extends TraderOrderVo {
  /** 当前登录人是否可审批（业务 waiting + 当前用户有待办） */
  canAudit?: boolean;
  /** 当前登录人是否可重新提交（draft + 创建人；back/cancel + 流程发起人 + 有待办） */
  canSubmit?: boolean;
  /** 当前用户待办任务 ID（canAudit/canSubmit 为 true 时有值，办理时传 workflow completeTask） */
  currentTaskId?: number;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 交易合约交付状态：0未开始交付；1交付完成；2交付中（安恒推送，与 orderStatus 独立） */
  deliveryStatus?: string;
  /** 订单服务费信息 */
  traderOrderServiceFeeVo?: TraderOrderServiceFeeVo;
  /** 草稿服务费信息（服务费调整后的数据） */
  draftServiceFeeVo?: TraderOrderServiceFeeVo | TraderOrderServiceFeeVo[];
  /** 订单审核流转记录（平台管理员查看详情时返回） */
  workflowList?: TraderOrderWorkflowVo[];
  /** 草稿服务费ID */
  draftFeeId?: number;
}

/**
 * 获取订单详情（平台方）
 * @description 获取订单详细信息，包含审核流转记录和服务费信息
 * @param id 订单ID
 * @returns Promise<TraderOrderDetailVo>
 */
export const getOrderAuditDetail = (id: string | number) => {
  return request<TraderOrderDetailVo>({
    url: `/data-trade/traderOrder/${id}`,
    method: 'get'
  });
};

/**
 * 订单独立审批批量办理（合同 / 服务费 / 凭证）
 * POST /data-trade/orderAudit/contract/batch-audit
 * @param params 批量办理参数
 */
export const batchAuditOrderIndependent = (params: OrderIndependentBatchAuditHandleBo) => {
  return request<void>({
    url: '/data-trade/orderAudit/contract/batch-audit',
    method: 'post',
    data: params
  });
};
