/** 体验统计查询参数。 */
export interface ExperienceStatisticsQuery {
  /** 统计开始时间 */
  beginTime: string;
  /** 统计结束时间 */
  endTime: string;
}

/** 接口通用响应结构。 */
export interface ExperienceStatisticsResponse<T> {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 返回数据 */
  data?: T;
}

/** 体验订单汇总统计。 */
export interface ExperienceStatisticsSummaryVo {
  /** 总体验次数 */
  totalExperienceCount?: number;
  /** 体验用户数 */
  experienceUserCount?: number;
  /** 反馈数量 */
  feedbackCount?: number;
  /** 平均评分 */
  averageRating?: number;
}

/** 体验订单趋势项。 */
export interface ExperienceStatisticsTrendVo {
  /** 日期 */
  date?: string;
  /** 体验次数 */
  count?: number;
}

/** 体验产品类型占比项。 */
export interface ExperienceProductTypeVo {
  /** 产品类型名称 */
  name?: string;
  /** 占比数值 */
  value?: number;
}

/** 热门体验产品项。 */
export interface ExperienceHotProductVo {
  /** 排名 */
  rank?: number;
  /** 数据产品名称 */
  productName?: string;
  /** 卖方名称 */
  sellerName?: string;
  /** 体验次数 */
  experienceCount?: number;
}

/** 体验订单评分分布项。 */
export interface ExperienceRatingDistributionVo {
  /** 评分名称 */
  name?: string;
  /** 数量 */
  value?: number;
}
