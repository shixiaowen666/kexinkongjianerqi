package org.dromara.trustspace.report.service.support;

import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.trustspace.stat.domain.bo.TsStatQueryBo;
import org.dromara.trustspace.stat.domain.vo.TsStatMetricVo;
import org.dromara.trustspace.stat.domain.vo.TsStatOverviewVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopItemVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopicVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTrendPointVo;
import org.dromara.trustspace.stat.service.ITsStatService;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * 报告章节构建器：全部指标取自 W6 经营分析服务 {@link ITsStatService}（overview / trend / top / topic），与 P21–P23 页面同口径
 * <p>
 * 说明：ITsStatService 按登录态收敛空间范围，调用方（ReportGenerator）需在任务创建人的 Sa-Token 上下文中调用；
 * 一期订单数据由 W6 经 Phase1OrderGateway 写入 ts_stat_daily，本类不直接触碰一期表。
 * 版本：v2.0.0-m2  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class ReportSectionBuilder {

    private static final DecimalFormat AMT = new DecimalFormat("#,##0");

    private final ITsStatService statService;

    /** 章节构建上下文 */
    @Data
    public static class Ctx {
        /** null = 全部空间（W6 以 0 表示） */
        private Long spaceId;
        private String scopeName;
        private LocalDate start;
        private LocalDate end;
        /** 跨章节共享指标（供「运营建议」使用） */
        private Map<String, Object> shared = new LinkedHashMap<>();

        public static Ctx of(Long spaceId, String scopeName, LocalDate start, LocalDate end) {
            Ctx c = new Ctx();
            c.spaceId = spaceId;
            c.scopeName = scopeName;
            c.start = start;
            c.end = end;
            return c;
        }

        long days() {
            return ChronoUnit.DAYS.between(start, end) + 1;
        }
    }

    /** 构建结果 */
    public record Built(String code, String title, String html, String chartJson, String metricsJson) {
    }

    public Built build(String code, Ctx ctx) {
        return switch (code) {
            case "summary" -> summary(ctx);
            case "trade" -> trade(ctx);
            case "demand" -> demand(ctx);
            case "partner" -> partner(ctx);
            case "product" -> product(ctx);
            case "region" -> region(ctx);
            case "suggest" -> suggest(ctx);
            default -> throw new IllegalArgumentException("未知章节：" + code);
        };
    }

    // ------------------------------------------------------------------ 章节

    /** 经营概览：W6 overview 七项指标 + 环比 */
    private Built summary(Ctx c) {
        TsStatOverviewVo ov = statService.overview(query(c));
        Map<String, TsStatMetricVo> mm = new LinkedHashMap<>();
        ov.getMetrics().forEach(m -> mm.put(m.getKey(), m));
        TsStatMetricVo oc = mm.get("orderCount");
        TsStatMetricVo oa = mm.get("orderAmount");
        TsStatMetricVo nd = mm.get("newDemands");
        TsStatMetricVo np = mm.get("newPartners");
        TsStatMetricVo ns = mm.get("newSolutions");
        TsStatMetricVo au = mm.get("activeUsers");
        TsStatMetricVo vc = mm.get("visitCount");

        Map<String, Object> m = new LinkedHashMap<>();
        for (TsStatMetricVo v : ov.getMetrics()) {
            m.put(v.getKey(), v.getValue());
            m.put(v.getKey() + "Prev", v.getPrevValue());
            m.put(v.getKey() + "Ratio", v.getRatio());
        }
        m.put("lastStatDate", ov.getLastStatDate());
        c.shared.putAll(m);

        StringBuilder h = new StringBuilder();
        h.append("<h3>经营概览</h3>");
        h.append("<p>").append(esc(c.scopeName)).append("在 ").append(c.start).append(" 至 ").append(c.end).append(" 期间，累计成交 <b>")
            .append(num(oc)).append("</b> 单、交易额 <b>").append(amt(oa)).append("</b> 元，").append(trendText(oa, "交易额"))
            .append("；新增需求 <b>").append(num(nd)).append("</b> 条，").append(trendText(nd, "需求量"))
            .append("；新增伙伴 <b>").append(num(np)).append("</b> 家、新增解决方案 ").append(num(ns)).append(" 个；活跃用户 ").append(num(au))
            .append(" 人，门户访问量 ").append(num(vc)).append(" 次。")
            .append(ov.getLastStatDate() == null ? "" : "（日汇总截至 " + ov.getLastStatDate() + "）").append("</p>");
        List<List<String>> rows = new ArrayList<>();
        for (TsStatMetricVo v : ov.getMetrics()) {
            boolean money = "AMOUNT".equals(v.getUnit());
            rows.add(List.of(v.getLabel(), money ? amt(v) : num(v), money ? AMT.format(nz(v.getPrevValue())) : String.valueOf(nz(v.getPrevValue()).longValue()), pct(v.getRatio())));
        }
        h.append(table(List.of("指标", "本期", "上期", "环比"), rows));
        return new Built("summary", "经营概览", h.toString(), null, JsonUtils.toJsonString(m));
    }

    /** 交易分析：W6 trend（粒度按周期长度） */
    private Built trade(Ctx c) {
        TsStatQueryBo bo = query(c);
        long days = c.days();
        bo.setGranularity(days <= 31 ? "DAY" : days <= 120 ? "WEEK" : "MONTH");
        List<TsStatTrendPointVo> pts = statService.trend(bo);
        List<String> x = new ArrayList<>();
        List<BigDecimal> amt = new ArrayList<>();
        List<Long> cnt = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        long totalCnt = 0;
        String peak = "-";
        BigDecimal peakV = null;
        for (TsStatTrendPointVo p : pts) {
            String label = "DAY".equals(bo.getGranularity()) && p.getLabel() != null && p.getLabel().length() == 10 ? p.getLabel().substring(5) : p.getLabel();
            x.add(label);
            BigDecimal a = nz(p.getOrderAmount());
            amt.add(a);
            cnt.add(nz(p.getOrderCount()));
            total = total.add(a);
            totalCnt += nz(p.getOrderCount());
            if (peakV == null || a.compareTo(peakV) > 0) {
                peakV = a;
                peak = p.getLabel();
            }
        }
        Map<String, Object> chart = new LinkedHashMap<>();
        chart.put("type", "line");
        chart.put("x", x);
        chart.put("series", List.of(Map.of("name", "交易额", "data", amt), Map.of("name", "订单数", "data", cnt)));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("orderAmount", total);
        m.put("orderCount", totalCnt);
        m.put("peak", peak);
        m.put("granularity", bo.getGranularity());
        m.put("avgAmount", totalCnt == 0 ? BigDecimal.ZERO : total.divide(BigDecimal.valueOf(totalCnt), 2, RoundingMode.HALF_UP));
        List<List<String>> rows = new ArrayList<>();
        for (int i = 0; i < x.size(); i++) {
            rows.add(List.of(x.get(i), AMT.format(amt.get(i)), String.valueOf(cnt.get(i))));
        }
        String h = "<h3>交易分析</h3><p>本期交易订单 <b>" + totalCnt + "</b> 单、交易额 <b>" + AMT.format(total) + "</b> 元，客单价 "
            + AMT.format(m.get("avgAmount")) + " 元；" + (totalCnt == 0 ? "期内无成交。" : "交易峰值出现在 <b>" + esc(peak) + "</b>。") + "</p>"
            + table(List.of("周期", "交易额（元）", "订单数"), rows);
        return new Built("trade", "交易分析", h, JsonUtils.toJsonString(chart), JsonUtils.toJsonString(m));
    }

    /** 需求分析：W6 topic DEMAND × TYPE（饼图）/ × INDUSTRY（表格） */
    private Built demand(Ctx c) {
        TsStatTopicVo byType = statService.topic(topic(c, "DEMAND", "TYPE", 20));
        TsStatTopicVo byInd = statService.topic(topic(c, "DEMAND", "INDUSTRY", 20));
        long total = nz(byType.getTotalCount());
        String hotInd = byInd.getRows().isEmpty() ? "-" : byInd.getRows().get(0).getObjName();
        String hotType = byType.getRows().isEmpty() ? "-" : byType.getRows().get(0).getObjName();
        c.shared.put("hotIndustry", hotInd);
        c.shared.put("hotType", hotType);
        Map<String, Object> chart = new LinkedHashMap<>();
        chart.put("type", "pie");
        chart.put("data", byType.getRows().stream().map(r -> Map.of("name", label(r), "value", nz(r.getDemandCount()))).toList());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("newDemands", total);
        m.put("hotIndustry", hotInd);
        m.put("hotType", hotType);
        m.put("industryCount", byInd.getRows().size());
        String h = "<h3>需求分析</h3><p>本期新增需求 <b>" + total + "</b> 条，覆盖 " + byInd.getRows().size() + " 个行业，热门领域为 <b>" + esc(hotInd)
            + "</b>，主要类型为 <b>" + esc(hotType) + "</b>。</p>"
            + table(List.of("行业", "需求数", "占比"), byInd.getRows().stream().map(r -> List.of(label(r), String.valueOf(nz(r.getDemandCount())), pctPlain(r.getPercent()))).toList());
        return new Built("demand", "需求分析", h, JsonUtils.toJsonString(chart), JsonUtils.toJsonString(m));
    }

    /** 生态伙伴：W6 topic PARTNER × TYPE（新增入驻构成）+ top PARTNER（交易贡献） */
    private Built partner(Ctx c) {
        TsStatTopicVo added = statService.topic(topic(c, "PARTNER", "TYPE", 20));
        TsStatQueryBo tb = query(c);
        tb.setType("PARTNER");
        tb.setLimit(5);
        List<TsStatTopItemVo> top = statService.top(tb);
        long addedCnt = nz(added.getTotalCount());
        Map<String, Object> chart = new LinkedHashMap<>();
        chart.put("type", "bar");
        chart.put("x", top.stream().map(TsStatTopItemVo::getObjName).toList());
        chart.put("series", List.of(Map.of("name", "交易额", "data", top.stream().map(r -> nz(r.getOrderAmount())).toList())));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("partnerAdded", addedCnt);
        m.put("topPartner", top.isEmpty() ? null : top.get(0).getObjName());
        c.shared.put("partnerAdded", addedCnt);
        StringBuilder h = new StringBuilder("<h3>生态伙伴</h3><p>本期新增入驻伙伴 <b>").append(addedCnt).append("</b> 家");
        if (!added.getRows().isEmpty()) {
            h.append("（");
            for (int i = 0; i < added.getRows().size(); i++) {
                TsStatTopItemVo r = added.getRows().get(i);
                h.append(i > 0 ? "、" : "").append(esc(label(r))).append(" ").append(nz(r.getPartnerCount())).append(" 家");
            }
            h.append("）");
        }
        h.append("；").append(top.isEmpty() ? "期内伙伴暂无交易贡献。" : "交易贡献最高的伙伴为 <b>" + esc(top.get(0).getObjName()) + "</b>。").append("</p>");
        h.append(table(List.of("排名", "伙伴", "交易额（元）", "订单数", "占比"), top.stream().map(r -> List.of(String.valueOf(r.getRank()), r.getObjName(), AMT.format(nz(r.getOrderAmount())), String.valueOf(nz(r.getOrderCount())), pctPlain(r.getPercent()))).toList()));
        return new Built("partner", "生态伙伴", h.toString(), JsonUtils.toJsonString(chart), JsonUtils.toJsonString(m));
    }

    /** 产品热度：W6 top PRODUCT（Top10） */
    private Built product(Ctx c) {
        TsStatQueryBo tb = query(c);
        tb.setType("PRODUCT");
        tb.setLimit(10);
        List<TsStatTopItemVo> top = statService.top(tb);
        Map<String, Object> chart = new LinkedHashMap<>();
        chart.put("type", "bar");
        chart.put("x", top.stream().map(TsStatTopItemVo::getObjName).toList());
        chart.put("series", List.of(Map.of("name", "交易额", "data", top.stream().map(r -> nz(r.getOrderAmount())).toList())));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("topCount", top.size());
        m.put("topProduct", top.isEmpty() ? null : top.get(0).getObjName());
        m.put("top3Share", top.stream().limit(3).map(TsStatTopItemVo::getPercent).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add));
        c.shared.put("topProduct", m.get("topProduct"));
        String h = "<h3>产品热度</h3><p>本期交易额 Top" + top.size() + " 产品如下" + (top.isEmpty() ? "（期内无成交）" : "，榜首为 <b>" + esc(top.get(0).getObjName()) + "</b>，前三名合计占比 " + m.get("top3Share") + "%") + "。</p>"
            + table(List.of("排名", "产品", "所属空间", "交易额（元）", "订单数", "占比"), top.stream().map(r -> List.of(String.valueOf(r.getRank()), r.getObjName(), nvl(r.getSpaceName()), AMT.format(nz(r.getOrderAmount())), String.valueOf(nz(r.getOrderCount())), pctPlain(r.getPercent()))).toList());
        return new Built("product", "产品热度", h, JsonUtils.toJsonString(chart), JsonUtils.toJsonString(m));
    }

    /** 区域分布：W6 topic TRADE × REGION */
    private Built region(Ctx c) {
        TsStatTopicVo t = statService.topic(topic(c, "TRADE", "REGION", 30));
        List<TsStatTopItemVo> rows = t.getRows();
        Map<String, Object> chart = new LinkedHashMap<>();
        chart.put("type", "pie");
        chart.put("data", rows.stream().map(r -> Map.of("name", r.getObjName(), "value", nz(r.getOrderAmount()))).toList());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("regionCount", rows.size());
        m.put("topRegion", rows.isEmpty() ? null : rows.get(0).getObjName());
        String h = "<h3>区域分布</h3><p>本期交易覆盖 <b>" + rows.size() + "</b> 个地市" + (rows.isEmpty() ? "" : "，交易额最高的为 <b>" + esc(rows.get(0).getObjName()) + "</b>（占比 " + pctPlain(rows.get(0).getPercent()) + "）") + "。</p>"
            + table(List.of("地市", "交易额（元）", "订单数", "占比"), rows.stream().map(r -> List.of(r.getObjName(), AMT.format(nz(r.getOrderAmount())), String.valueOf(nz(r.getOrderCount())), pctPlain(r.getPercent()))).toList());
        return new Built("region", "区域分布", h, JsonUtils.toJsonString(chart), JsonUtils.toJsonString(m));
    }

    /** 规则模板生成结论与建议（规则可复核，见各 if 分支） */
    private Built suggest(Ctx c) {
        List<String> tips = new ArrayList<>();
        Object ratio = c.shared.get("orderAmountRatio");
        if (ratio instanceof BigDecimal r) {
            if (r.compareTo(BigDecimal.valueOf(-10)) < 0) {
                tips.add("交易额环比下降 " + r.abs() + "%，建议排查头部产品续约与伙伴活跃度，必要时开展促活活动。");
            } else if (r.compareTo(BigDecimal.valueOf(20)) > 0) {
                tips.add("交易额环比增长 " + r + "%，建议总结增长来源并复制到同类行业空间。");
            } else {
                tips.add("交易额环比基本平稳（" + r + "%），建议持续关注新增需求的转化。");
            }
        } else if (c.shared.containsKey("orderAmount")) {
            tips.add("上期无可比交易数据，建议以本期为基线持续跟踪交易额与订单数。");
        }
        Object dr = c.shared.get("newDemandsRatio");
        if (dr instanceof BigDecimal r && r.compareTo(BigDecimal.valueOf(15)) > 0) {
            tips.add("新增需求环比增长 " + r + "%，建议客户经理一部 / 二部加快认领与首次跟进，避免需求积压。");
        }
        if (c.shared.get("hotIndustry") != null && !"-".equals(c.shared.get("hotIndustry"))) {
            tips.add("需求热门领域为「" + c.shared.get("hotIndustry") + "」，建议优先补充该领域在架产品与解决方案。");
        }
        Object added = c.shared.get("partnerAdded");
        if (added instanceof Number n && n.longValue() == 0) {
            tips.add("本期无新增入驻伙伴，建议结合行业活动加大招募力度。");
        }
        if (c.shared.get("topProduct") != null) {
            tips.add("热销产品「" + c.shared.get("topProduct") + "」可作为门户首页推荐位重点展示。");
        }
        if (tips.isEmpty()) {
            tips.add("本期各项指标平稳，建议保持现有运营节奏并关注需求转化。");
        }
        StringBuilder h = new StringBuilder("<h3>运营建议</h3><ol>");
        tips.forEach(t -> h.append("<li>").append(esc(t)).append("</li>"));
        h.append("</ol>");
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("tipCount", tips.size());
        return new Built("suggest", "运营建议", h.toString(), null, JsonUtils.toJsonString(m));
    }

    // ------------------------------------------------------------------ helpers

    private static TsStatQueryBo query(Ctx c) {
        TsStatQueryBo bo = new TsStatQueryBo();
        bo.setSpaceId(c.spaceId == null ? 0L : c.spaceId);
        bo.setPeriod("CUSTOM");
        bo.setStart(c.start);
        bo.setEnd(c.end);
        return bo;
    }

    private static TsStatQueryBo topic(Ctx c, String topic, String dim, int limit) {
        TsStatQueryBo bo = query(c);
        bo.setTopic(topic);
        bo.setDim(dim);
        bo.setLimit(limit);
        return bo;
    }

    private static String label(TsStatTopItemVo r) {
        return r.getObjName() == null || r.getObjName().isBlank() ? nvl(r.getObjId()) : r.getObjName();
    }

    private static String nvl(String s) {
        return s == null ? "-" : s;
    }

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private static long nz(Long v) {
        return v == null ? 0L : v;
    }

    private static String num(TsStatMetricVo v) {
        return v == null ? "0" : String.valueOf(nz(v.getValue()).longValue());
    }

    private static String amt(TsStatMetricVo v) {
        return v == null ? "0" : AMT.format(nz(v.getValue()));
    }

    private static String pct(BigDecimal r) {
        return r == null ? "-" : (r.signum() > 0 ? "+" : "") + r + "%";
    }

    private static String pctPlain(BigDecimal r) {
        return r == null ? "-" : r + "%";
    }

    private static String trendText(TsStatMetricVo v, String name) {
        BigDecimal r = v == null ? null : v.getRatio();
        if (r == null) {
            return name + "无上期可比数据";
        }
        if (r.signum() == 0) {
            return name + "环比持平";
        }
        return name + "环比" + (r.signum() > 0 ? "上升 " : "下降 ") + r.abs() + "%";
    }

    private static String table(List<String> heads, List<List<String>> rows) {
        if (rows.isEmpty()) {
            return "<p class=\"empty\">期内暂无数据</p>";
        }
        StringBuilder sb = new StringBuilder("<table class=\"rpt-table\"><thead><tr>");
        heads.forEach(x -> sb.append("<th>").append(esc(x)).append("</th>"));
        sb.append("</tr></thead><tbody>");
        rows.forEach(r -> {
            sb.append("<tr>");
            r.forEach(x -> sb.append("<td>").append(esc(x)).append("</td>"));
            sb.append("</tr>");
        });
        return sb.append("</tbody></table>").toString();
    }

    private static String esc(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
