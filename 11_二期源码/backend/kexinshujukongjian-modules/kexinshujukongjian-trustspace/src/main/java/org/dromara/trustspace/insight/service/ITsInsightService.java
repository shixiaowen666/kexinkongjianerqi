package org.dromara.trustspace.insight.service;

import org.dromara.trustspace.insight.domain.bo.TsInsightQueryBo;
import org.dromara.trustspace.insight.domain.vo.TsInsightGapVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightItemVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightSummaryVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightTrendVo;

import java.util.List;

/**
 * 需求洞察服务（P04）：热门领域 / 趋势 / 类型分布 / 同类 Top / 结论摘要 / 价格走势 / 供需缺口
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsInsightService {

    /** 热门领域（按行业：需求数 / 预期价值 / 环比 / 占比，含热度排名） */
    List<TsInsightItemVo> hot(TsInsightQueryBo bo);

    /** 需求趋势（新增需求数 + 预期价值，按日 / 周 / 月自动降采样） */
    TsInsightTrendVo trend(TsInsightQueryBo bo);

    /** 类型分布 */
    List<TsInsightItemVo> typeDist(TsInsightQueryBo bo);

    /** 同类需求 Top（按标签聚类：频次 / 预期价值 / 代表需求） */
    List<TsInsightItemVo> similarTop(TsInsightQueryBo bo);

    /** 结论摘要（规则模板） */
    TsInsightSummaryVo summary(TsInsightQueryBo bo);

    /** 价格走势（一期订单：客单价 / 交易额 / 订单数，经 Phase1OrderGateway） */
    TsInsightTrendVo price(TsInsightQueryBo bo);

    /** 供需缺口（按行业：需求数 − 在架产品数） */
    List<TsInsightGapVo> gap(TsInsightQueryBo bo);
}
