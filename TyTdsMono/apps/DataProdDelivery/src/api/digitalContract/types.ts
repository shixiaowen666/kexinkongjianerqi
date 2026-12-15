/**
 * 标题：types.ts
 * 功能：数字合约相关类型定义
 * 说明：数据产品交付平台；数字合约详情接口请求与响应类型
 * 当前版本：1.0
 * 创建信息：Created by 郭旭东 on 2026-09-10
 * 修改记录：
 *   - 2026-09-10：从数据交易平台迁移
 */

/**
 * 数字合约详情响应类型
 */
export interface TraderOrderContractVo {
  createDept?: number;
  createBy?: number;
  createTime?: string;
  updateBy?: number;
  updateTime?: string;
  params?: Record<string, any>;
  id?: number;
  orderId?: number;
  orderNo?: string;
  contractNo?: string;
  status?: string; // draft草稿；negotiating协商中；pending_buyer_sign待买方签署；filed已备案；performing履行中；terminated已终止
  contractName?: string;
  contractFile?: string;
  fileName?: string;
  contractOssId?: number;
  contractJson?: string; // 合约JSON字符串
  signTime?: string;
  validStartTime?: string;
  validEndTime?: string;
}

/**
 * 合约JSON结构类型
 */
export interface ContractJson {
  contractCode: string; // 合约编码
  contractName: string; // 合约名称
  description: string; // 合约描述
  version: string; // 合约版本号
  status: string; // 合约状态
  productCode: string; // 产品编码
  productName: string; // 产品名称
  validStartTime: string; // 有效期开始时间
  validEndTime: string; // 有效期结束时间
  signTime: string; // 签署时间
  filingTime: string; // 归档时间
  buyer: string; // 买方标识（用户名）
  buyerConnector: string; // 买方连接器名称
  buyerConnectorCode: string; // 买方连接器编码
  buyerIdentityCode: string; // 买方身份编码
  seller: string; // 卖方标识（用户名）
  sellerConnector: string; // 卖方连接器名称
  sellerConnectorCode: string; // 卖方连接器编码
  sellerIdentityCode: string; // 卖方身份编码
  allowBehaviors: string[]; // 允许的行为列表（白名单）
  denyBehaviors: string[]; // 禁止的行为列表（黑名单）
  dutyBehaviors: string[]; // 义务行为列表（必须执行的操作）
  allowConstraints: Constraint[]; // 允许行为对应的约束条件列表
  denyConstraints: Constraint[]; // 禁止行为对应的约束条件列表
  dutyConstraints: Constraint[]; // 义务行为对应的约束条件列表
}

/**
 * 约束条件类型
 */
export interface Constraint {
  constraint: string; // 约束类型：time_range=时间范围/use_count=使用次数/delivery_connector=交付连接器/use_connector=使用连接器/runtime_env=运行环境/delivery_method=交付方式
  operator: string; // 操作符：eq=等于/ne=不等于/gt=大于/lt=小于/ge=大于等于/le=小于等于/between=区间
  value: string; // 约束值
  unit: string; // 单位
}
