/**
 * 标题：      api/connector/accessConfig/types.ts
 * 功能：      连接器接入配置 类型定义
 * 说明：      基础支撑平台-连接器管理-连接器接入配置，全局唯一一条配置
 * 当前版本：  1.1
 * 创建信息：  Created by 曹奇虎 on 2026-08-07
 * 修改记录：
 * 修改人：        曹奇虎
 *   - 2026-08-07：新增接入配置详情与保存类型定义
 *   - 2026-08-07：对齐后端 BasicConnectorAccessConfigVo / BasicConnectorAccessConfigBo
 */

/** 接入配置页面可编辑字段名 */
export type ConnectorAccessConfigField = 'baseUrl' | 'appKey' | 'appSecret';

/** 连接器接入配置详情（BasicConnectorAccessConfigVo） */
export interface ConnectorAccessConfigVO {
  /** 主键，保存时回传则为更新 */
  configId?: number;
  /** 注册接口地址 */
  baseUrl?: string;
  /** 鉴权 AK */
  appKey?: string;
  /** 鉴权 SK */
  appSecret?: string;
  /** 4.2 功能节点 URL，未配置时后端取 gateway.public-url + /basic-support */
  functionNodeUrl?: string;
  /** 4.1 生成连接器租户路径，未配置时后端取库表默认值 */
  generateTenantPath?: string;
  /** 4.2 连接器注册激活路径，未配置时后端取库表默认值 */
  registerPath?: string;
  /** HTTP 超时毫秒，未配置时后端取库表默认值 */
  timeoutMs?: number;
}

/**
 * 接入配置保存入参（BasicConnectorAccessConfigBo）
 * baseUrl / appKey / appSecret 后端必填，configId 有值则更新、无值则新增
 */
export interface ConnectorAccessConfigForm {
  /** 主键，有值则更新，无值则新增 */
  configId?: number;
  /** 注册接口地址 */
  baseUrl: string;
  /** 鉴权 AK */
  appKey: string;
  /** 鉴权 SK */
  appSecret: string;
  /** 4.2 功能节点 URL */
  functionNodeUrl?: string;
  /** 4.1 生成连接器租户路径 */
  generateTenantPath?: string;
  /** 4.2 连接器注册激活路径 */
  registerPath?: string;
  /** HTTP 超时毫秒 */
  timeoutMs?: number;
}
