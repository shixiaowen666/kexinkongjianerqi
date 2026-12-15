/**
 * 标题：      index.ts
 * 功能：      生态管理-需求库接口
 * 说明：      需求库分页列表及后续录入、跟进等接口
 * 当前版本：   1.1
 * 创建信息：   Created by yaolei on 2026-12-07
 * 修改记录：
 * 修改人：       yaolei
 *   -  2026-12-07：创建：生态管理-需求库接口；列表接口对接 GET /eco/demand/list
 */

import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { RequirementPoolListQuery, RequirementPoolPageResult } from './types';

/**
 * 需求库列表
 * GET /eco/demand/list
 * @param query 查询条件：需求名称、行业 industryType、紧急程度 urgency、状态 status（字典 EcoDemandStatus）、分页
 */
export const listRequirementPoolPage = (query: RequirementPoolListQuery): AxiosPromise<RequirementPoolPageResult> => {
  return request({
    url: '/eco/demand/list',
    method: 'get',
    params: query
  });
};
