/*
 * 标题：      productExperienceReview/index.ts
 * 功能：      体验产品审核接口封装
 * 说明：      字段严格对应接口文档，禁止前端字段映射
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-08-20
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-16
 * 修改内容：      列表关闭 repeatSubmit，避免连点查询误报「请勿重复提交」
 */
import request from '@/utils/request';
import type { IndustryCategoryListResult } from '@/api/industryCategory/types';
import type {
  DataProductExperienceApprovalDetailVo,
  DataProductExperienceApprovalQuery,
  DataProductExperienceApprovalVo,
  DataProductExperienceAuditBo,
  DataProductExperienceBatchAuditBo,
  TableDataInfo
} from './type';

export type {
  DataProductExperienceApprovalDetailVo,
  DataProductExperienceApprovalQuery,
  DataProductExperienceApprovalVo,
  DataProductExperienceAuditBo,
  DataProductExperienceBatchAuditBo,
  ProductExperienceOssFileVo,
  TableDataInfo
} from './type';

const baseUrl = '/data-trade/data-product/experience-approvals';

/**
 * 查询行业分类原始列表
 * @author anran
 * @date 2026-08-20
 */
export const listProductExperienceIndustryCategory = (): Promise<IndustryCategoryListResult> => {
  return request({ url: '/data-trade/industry-category/list', method: 'get' });
};

/**
 * 体验产品审核分页列表
 * @author anran
 * @date 2026-08-20
 */
export const listProductExperienceApproval = (
  query?: DataProductExperienceApprovalQuery
): Promise<TableDataInfo<DataProductExperienceApprovalVo>> => {
  const { pageNum, pageSize, orderByColumn, isAsc, ...data } = query || {};
  return request({
    url: `${baseUrl}/page`,
    method: 'post',
    params: { pageNum, pageSize, orderByColumn, isAsc },
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 体验产品审核详情
 * @author anran
 * @date 2026-08-20
 */
export const getProductExperienceApprovalDetail = (recordId: string | number): Promise<{ data?: DataProductExperienceApprovalDetailVo }> => {
  return request({ url: `${baseUrl}/detail/${recordId}`, method: 'get' });
};

/**
 * 体验产品审批通过
 * @author anran
 * @date 2026-08-20
 */
export const approveProductExperienceApproval = (data: DataProductExperienceAuditBo): Promise<void> => {
  return request({ url: `${baseUrl}/approve`, method: 'post', data });
};

/**
 * 体验产品审批驳回
 * @author anran
 * @date 2026-08-20
 */
export const rejectProductExperienceApproval = (data: DataProductExperienceAuditBo): Promise<void> => {
  return request({ url: `${baseUrl}/reject`, method: 'post', data });
};

/**
 * 体验产品批量审批
 * POST /data-trade/data-product/experience-approvals/batch-audit
 */
export const batchAuditProductExperienceApproval = (data: DataProductExperienceBatchAuditBo): Promise<void> => {
  return request({ url: `${baseUrl}/batch-audit`, method: 'post', data });
};
