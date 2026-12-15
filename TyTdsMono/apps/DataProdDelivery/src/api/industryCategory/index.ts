/**
 * 标题：      api/industryCategory/index.ts
 * 功能：      行业分类 API
 * 说明：      查询行业分类树；类型复用 @/types/industryCategory
 * 当前版本：  1.1
 * 创建信息：  Created by 郭旭东 on 2026-08-21
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-21
 * 修改内容：      类型改为引用公共 types，去掉重复 types.ts
 */

import request from '@/utils/request';
import type { IndustryCategoryListResult } from '@/types/industryCategory';

const baseUrl = '/data-delivery';

/**
 * 查询行业分类树列表
 */
export const listIndustryCategory = (): Promise<IndustryCategoryListResult> => {
  return request({
    url: `${baseUrl}/industry-category/list`,
    method: 'get'
  });
};
