/**
 * 文件名：     index.ts
 * 功能：       党建中心API接口
 * 说明：       封装党建中心相关的增删改查接口
 * 当前版本：   1.0
 * 创建信息：   Created by 李杰 on 2026-06-24
 * 修改记录：
 * 修改人：      李杰
 *   - 2026-06-24：创建党建中心API接口文件
 *   - 2026-06-24：对接真实后端接口
 */

import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { PartyBuildingQuery, PartyBuildingVO, PartyBuildingForm } from './types';

/**
 * 查询党建中心列表
 * @param query 查询参数
 * @returns 党建中心列表数据
 */
export const fetchPartyBuildingList = (query?: PartyBuildingQuery): AxiosPromise<TableDataInfo<PartyBuildingVO>> => {
  return request({
    url: '/basic-support/partyBuilding/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询党建中心详情
 * @param buildingId 党建中心主键
 * @returns 党建中心详情数据
 */
export const getPartyBuildingDetail = (buildingId: number): AxiosPromise<PartyBuildingVO> => {
  return request({
    url: `/basic-support/partyBuilding/${buildingId}`,
    method: 'get'
  });
};

/**
 * 新增党建中心
 * @param data 党建中心表单数据
 * @returns 操作结果
 */
export const postPartyBuilding = (data: PartyBuildingForm) => {
  return request({
    url: '/basic-support/partyBuilding',
    method: 'post',
    data
  });
};

/**
 * 修改党建中心
 * @param data 党建中心表单数据
 * @returns 操作结果
 */
export const putPartyBuilding = (data: PartyBuildingForm) => {
  return request({
    url: '/basic-support/partyBuilding',
    method: 'put',
    data
  });
};

/**
 * 删除党建中心
 * @param buildingId 党建中心主键
 * @returns 操作结果
 */
export const deletePartyBuilding = (buildingId: number) => {
  return request({
    url: `/basic-support/partyBuilding/${buildingId}`,
    method: 'put'
  });
};

/**
 * 批量删除党建中心
 * @param buildingIds 党建中心主键数组
 * @returns 操作结果
 */
export const batchDeletePartyBuilding = (buildingIds: number[]) => {
  return request({
    url: `/basic-support/partyBuilding/${buildingIds.join(',')}`,
    method: 'put'
  });
};

/**
 * 导出党建中心列表
 * @param query 查询参数
 * @returns 导出文件
 */
export const exportPartyBuildingList = (query?: PartyBuildingQuery) => {
  return request({
    url: '/basic-support/partyBuilding/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  });
};
