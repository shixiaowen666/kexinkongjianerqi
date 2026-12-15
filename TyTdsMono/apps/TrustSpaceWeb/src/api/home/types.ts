/**
 * 标题：      api/home/types.ts
 * 功能：      后台首页统计类型
 * 说明：      对齐 GET /basic-support/home-page/statistics（HomePageStatisticsVo）
 * 当前版本：  1.1
 * 创建信息：  Created by 杨一良 on 2026-10-19
 * 修改记录：
 *   - 2026-10-19：分布项对齐 code / name / count
 */

/** 分布项 HomePageDistributionVo */
export interface HomePageDistributionVo {
  /** 分类编码 */
  code?: string;
  /** 分类名称 */
  name?: string;
  /** 数量 */
  count?: number | string;
}

/** 首页统计 HomePageStatisticsVo */
export interface HomePageStatisticsVo {
  /** 正常用户总数 */
  userCount?: number | string;
  /** 正常数据资源总数 */
  resourceCount?: number | string;
  /** 已审核通过数据产品总数，包含已上架和未上架 */
  productApprovedCount?: number | string;
  /** 已上架数据产品总数 */
  productListedCount?: number | string;
  /** 数据产品登记类型分布 */
  registerTypeDistribution?: HomePageDistributionVo[];
  /** 数据产品登记状态分布 */
  registerStatusDistribution?: HomePageDistributionVo[];
}
