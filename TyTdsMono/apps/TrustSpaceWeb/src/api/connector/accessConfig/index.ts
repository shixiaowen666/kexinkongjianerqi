/**
 * 标题：      api/connector/accessConfig/index.ts
 * 功能：      连接器接入配置 接口
 * 说明：      基础支撑平台-连接器管理-连接器接入配置，全局唯一一条配置，
 *              查询与保存均已对接后端真实接口，保存为 upsert（configId 有值则更新）
 * 当前版本：  1.1
 * 创建信息：  Created by 曹奇虎 on 2026-08-07
 * 修改记录：
 * 修改人：        曹奇虎
 *   - 2026-08-07：新增接入配置详情查询与保存 mock 接口
 *   - 2026-08-07：对接后端 GET / POST /basic-support/connectorAccessConfig，移除 mock
 */
import type { AxiosPromise } from 'axios';
import request from '@/utils/request';
import type { ConnectorAccessConfigForm, ConnectorAccessConfigVO } from './types';

/**
 * 查询连接器接入配置（全局唯一）
 * GET /basic-support/connectorAccessConfig
 * @returns 注册接口地址、鉴权 AK/SK 及注册路径等配置项
 */
export const getConnectorAccessConfig = (): AxiosPromise<ConnectorAccessConfigVO> => {
  return request({
    url: '/basic-support/connectorAccessConfig',
    method: 'get'
  });
};

/**
 * 保存连接器接入配置（有则更新，无则新增）
 * POST /basic-support/connectorAccessConfig
 * @param data 配置内容，configId 有值则更新、无值则新增
 */
export const saveConnectorAccessConfig = (data: ConnectorAccessConfigForm): AxiosPromise<void> => {
  return request({
    url: '/basic-support/connectorAccessConfig',
    method: 'post',
    data
  });
};
