package org.dromara.trustspace.stat.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaMode;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.stat.domain.bo.TsStatQueryBo;
import org.dromara.trustspace.stat.domain.bo.TsStatTargetBo;
import org.dromara.trustspace.stat.domain.vo.TsStatDistributionVo;
import org.dromara.trustspace.stat.domain.vo.TsStatGrowthVo;
import org.dromara.trustspace.stat.domain.vo.TsStatOverviewVo;
import org.dromara.trustspace.stat.domain.vo.TsStatRebuildVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTargetVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopItemVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopicVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTrendPointVo;
import org.dromara.trustspace.stat.service.ITsStatService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * 经营分析（P21 生态经营总览 / P22 深度专题分析 / P23 规模与增长）
 * <p>
 * 公共参数：spaceId（管理员 0 / 省略 = 全部空间，其他角色取 X-Space-Id 且须为成员）；period=TODAY|7D|30D|90D|YEAR|CUSTOM（CUSTOM 需 start/end，≤365 天）。
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/stat")
public class TsStatController extends BaseController {

    private final ITsStatService statService;

    /** P21 指标卡（订单数 / 交易额 / 活跃用户 / 新增需求 / 新增伙伴 / 新增方案 / 访问量 / 在跟商机）+ 环比（compare=MOM 默认 | YOY 同比）；前 7 项取自 ts_stat_daily，在跟商机实时取 ts_opportunity 非终态 */
    @SaCheckPermission(value = {"ts:cockpit:query", "ts:scale:query"}, mode = SaMode.OR)
    @GetMapping("/overview")
    public R<TsStatOverviewVo> overview(TsStatQueryBo bo) {
        return R.ok(statService.overview(bo));
    }

    /** 趋势：granularity=DAY|WEEK|MONTH（省略时 ≤120 天按日，否则按月），缺日补零 */
    @SaCheckPermission(value = {"ts:cockpit:query", "ts:scale:query"}, mode = SaMode.OR)
    @GetMapping("/trend")
    public R<List<TsStatTrendPointVo>> trend(TsStatQueryBo bo) {
        return R.ok(statService.trend(bo));
    }

    /** 分布：dim=INDUSTRY（7 行业，附主题色 / 空间 ID）|REGION（11 地市）；percent 按交易额占比 */
    @SaCheckPermission(value = {"ts:cockpit:query", "ts:topic:query"}, mode = SaMode.OR)
    @GetMapping("/distribution")
    public R<List<TsStatDistributionVo>> distribution(TsStatQueryBo bo) {
        return R.ok(statService.distribution(bo));
    }

    /** 排行：type=PRODUCT|PARTNER，limit 默认 10、上限 50；按交易额降序，附占比 / 累计占比 */
    @SaCheckPermission(value = {"ts:cockpit:query", "ts:scale:rank"}, mode = SaMode.OR)
    @GetMapping("/top")
    public R<List<TsStatTopItemVo>> top(TsStatQueryBo bo) {
        return R.ok(statService.top(bo));
    }

    /** P22 专题：topic=TRADE|DEMAND|PARTNER|PRODUCT × dim=INDUSTRY|REGION|TYPE|TIME，sortBy=AMOUNT（默认）|COUNT|MOM，limit 默认 20、上限 50；CUSTOM 跨度 ≤24 个月 */
    @SaCheckPermission("ts:topic:query")
    @GetMapping("/topic")
    public R<TsStatTopicVo> topic(TsStatQueryBo bo) {
        return R.ok(statService.topic(bo));
    }

    /** P22 导出 Excel（与 /topic 同参，行数 ≤50，天然满足导出 ≤5000 行守卫） */
    @SaCheckPermission("ts:topic:export")
    @Log(title = "专题分析导出", businessType = BusinessType.EXPORT)
    @PostMapping("/topic/export")
    public void exportTopic(TsStatQueryBo bo, HttpServletResponse response) {
        TsStatTopicVo vo = statService.topic(bo);
        ExcelUtil.exportExcel(vo.getRows(), "专题分析-" + vo.getTopic() + "-" + vo.getDim(), TsStatTopItemVo.class, response);
    }

    /** P23 增长：metric=orderAmount|orderCount|activeUsers|newDemands|newPartners|newSolutions|visitCount，compare=YOY|MOM，dim=INDUSTRY|REGION|PARTNER|PRODUCT 拆解维度（默认行业）；含目标达成 / 曲线 / 贡献度（帕累托）/ 结构变化（≤30 维，超出归「其他」）；CUSTOM 跨度 ≤24 个月 */
    @SaCheckPermission("ts:scale:query")
    @GetMapping("/growth")
    public R<TsStatGrowthVo> growth(TsStatQueryBo bo) {
        return R.ok(statService.growth(bo));
    }

    /** 目标列表：spaceId（0 全部）/ periodType=MONTH|QUARTER|YEAR / periodPrefix（如 2026） */
    @SaCheckPermission("ts:scale:query")
    @GetMapping("/target")
    public R<List<TsStatTargetVo>> listTarget(@RequestParam(required = false) Long spaceId,
                                              @RequestParam(required = false) String periodType,
                                              @RequestParam(required = false) String periodPrefix) {
        return R.ok(statService.listTarget(spaceId, periodType, periodPrefix));
    }

    /** 目标保存（管理员；按 空间 + 周期类型 + 周期值 + 指标 upsert），返回 targetId */
    @SaCheckPermission("ts:scale:target")
    @Log(title = "经营目标", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/target")
    public R<Long> saveTarget(@Validated @RequestBody TsStatTargetBo bo) {
        return R.ok(statService.saveTarget(bo));
    }

    /** 手动重算日汇总（管理员）：date 省略为昨日；仅 delete-then-insert 该日期；范围 ≤365 天 */
    @SaCheckPermission("ts:cockpit:rebuild")
    @Log(title = "日汇总重算", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/rebuild")
    public R<TsStatRebuildVo> rebuild(@RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate date) {
        return R.ok(statService.rebuild(date));
    }
}
