package org.dromara.trustspace.insight.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.insight.domain.bo.TsInsightQueryBo;
import org.dromara.trustspace.insight.domain.vo.TsInsightGapVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightItemVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightSummaryVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightTrendVo;
import org.dromara.trustspace.insight.service.ITsInsightService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 需求洞察（P04）：热门领域 / 趋势 / 类型分布 / 同类 Top / 结论摘要 / 价格走势 / 供需缺口
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/insight")
public class TsInsightController extends BaseController {

    private final ITsInsightService insightService;

    /** 热门领域（行业热度排行） */
    @SaCheckPermission("ts:insight:query")
    @GetMapping("/hot")
    public R<List<TsInsightItemVo>> hot(TsInsightQueryBo bo) {
        return R.ok(insightService.hot(bo));
    }

    /** 需求趋势 */
    @SaCheckPermission("ts:insight:query")
    @GetMapping("/trend")
    public R<TsInsightTrendVo> trend(TsInsightQueryBo bo) {
        return R.ok(insightService.trend(bo));
    }

    /** 类型分布 */
    @SaCheckPermission("ts:insight:query")
    @GetMapping("/typeDist")
    public R<List<TsInsightItemVo>> typeDist(TsInsightQueryBo bo) {
        return R.ok(insightService.typeDist(bo));
    }

    /** 同类需求 Top10（标签聚类） */
    @SaCheckPermission("ts:insight:detail")
    @GetMapping("/similarTop")
    public R<List<TsInsightItemVo>> similarTop(TsInsightQueryBo bo) {
        return R.ok(insightService.similarTop(bo));
    }

    /** 结论摘要（规则模板生成） */
    @SaCheckPermission("ts:insight:query")
    @GetMapping("/summary")
    public R<TsInsightSummaryVo> summary(TsInsightQueryBo bo) {
        return R.ok(insightService.summary(bo));
    }

    /** 价格走势（一期订单） */
    @SaCheckPermission("ts:insight:query")
    @GetMapping("/price")
    public R<TsInsightTrendVo> price(TsInsightQueryBo bo) {
        return R.ok(insightService.price(bo));
    }

    /** 供需缺口（需求数 − 在架产品数，按行业） */
    @SaCheckPermission("ts:insight:query")
    @GetMapping("/gap")
    public R<List<TsInsightGapVo>> gap(TsInsightQueryBo bo) {
        return R.ok(insightService.gap(bo));
    }
}
