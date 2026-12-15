import request from '@/utils/request';
import type { IndustryCategoryListResult } from './types';
const baseUrl = '/basic-support';

/** 查询行业分类树列表 */
export const listIndustryCategory = (): Promise<IndustryCategoryListResult> => {
  return request({
    url: baseUrl + '/industry-category/list',
    method: 'get'
  });
};
