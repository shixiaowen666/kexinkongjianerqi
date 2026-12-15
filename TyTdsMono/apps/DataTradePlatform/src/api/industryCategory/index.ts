/*
 * 标题：      industryCategory/index.ts
 * 功能：      行业分类 API
 * 说明：      提供行业分类树查询接口
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-07-24
 * 修改记录：
 */
import request from '@/utils/request';
import type { IndustryCategoryListResult } from './types';
const baseUrl = '/data-trade';

/**
 * 查询行业分类树列表
 * @author anran
 * @date 2026-07-24
 * @returns {Promise<IndustryCategoryListResult>}
 */
export const listIndustryCategory = (): Promise<IndustryCategoryListResult> => {
  return request({
    url: baseUrl + '/industry-category/list',
    method: 'get'
  });
};
