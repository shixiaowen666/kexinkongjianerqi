package org.dromara.trustspace.insight.service.impl;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.util.PeriodRange;
import org.dromara.trustspace.insight.domain.bo.TsInsightQueryBo;
import org.dromara.trustspace.insight.domain.vo.TsInsightGapVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightItemVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightSummaryVo;
import org.dromara.trustspace.insight.domain.vo.TsInsightTrendVo;
import org.dromara.trustspace.insight.service.ITsInsightService;
import org.dromara.trustspace.phase1.dto.P1OrderStatDTO;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 需求洞察实现：只读聚合 W4 ts_demand / ts_demand_follow 与 W1 ts_shelf_item(ON)；价格走势经 Phase1OrderGateway（禁止直读 ts_p1_*）
 * <p>
 * 规则：供需缺口 = 按 industry_code 的有效需求数 − 该行业空间在架产品数；SHORT 缺口>0 / BALANCED =0 / SURPLUS <0。
 * SQL 遵守 08-金仓兼容清单（无 FILTER / 无 ::cast / 无 ILIKE / 无数组）。
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsInsightServiceImpl implements ITsInsightService {

    private static final Map<String, String> TYPE_LABEL = new LinkedHashMap<>();

    static {
        TYPE_LABEL.put("PURCHASE", "数据采购");
        TYPE_LABEL.put("PROCESS", "数据加工");
        TYPE_LABEL.put("CONSULT", "方案咨询");
        TYPE_LABEL.put("INTEGRATE", "系统集成");
        TYPE_LABEL.put("OTHER", "其他");
    }

    private final JdbcTemplate jdbc;
    private final Phase1OrderGateway orderGateway;

    @Override
    public List<TsInsightItemVo> hot(TsInsightQueryBo bo) {
        PeriodRange pr = range(bo);
        Filter f = filter(bo, false);
        List<Map<String, Object>> cur = jdbc.queryForList("select industry_code as k, count(1) as c, coalesce(sum(expected_value),0) as a from ts_demand where del_flag = '0' and create_time >= ? and create_time < ?"
            + f.sql + " group by industry_code", f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1))));
        List<Map<String, Object>> prev = jdbc.queryForList("select industry_code as k, count(1) as c from ts_demand where del_flag = '0' and create_time >= ? and create_time < ?"
            + f.sql + " group by industry_code", f.args(ts(pr.getPrevStart()), ts(pr.getPrevEnd().plusDays(1))));
        Map<String, Long> prevMap = new HashMap<>();
        prev.forEach(r -> prevMap.put((String) r.get("k"), num(r.get("c")).longValue()));
        long total = cur.stream().mapToLong(r -> num(r.get("c")).longValue()).sum();
        List<TsInsightItemVo> out = new ArrayList<>();
        for (IndustryEnum ind : IndustryEnum.values()) {
            Map<String, Object> r = cur.stream().filter(x -> ind.getCode().equals(x.get("k"))).findFirst().orElse(null);
            long c = r == null ? 0 : num(r.get("c")).longValue();
            if (r == null && StringUtils.isNotBlank(bo.getIndustryCode())) {
                continue;
            }
            TsInsightItemVo v = new TsInsightItemVo();
            v.setCode(ind.getCode());
            v.setName(ind.getLabel());
            v.setCount(c);
            v.setAmount(r == null ? BigDecimal.ZERO : dec(r.get("a")));
            v.setPrevCount(prevMap.getOrDefault(ind.getCode(), 0L));
            v.setRatio(ratio(c, v.getPrevCount()));
            v.setShare(total == 0 ? BigDecimal.ZERO : BigDecimal.valueOf(c * 100.0 / total).setScale(1, RoundingMode.HALF_UP));
            v.setExtra(ind.getTags());
            out.add(v);
        }
        out.sort(Comparator.comparing(TsInsightItemVo::getCount).reversed().thenComparing(TsInsightItemVo::getAmount, Comparator.reverseOrder()));
        for (int i = 0; i < out.size(); i++) {
            out.get(i).setRank(i + 1);
        }
        return out;
    }

    @Override
    public TsInsightTrendVo trend(TsInsightQueryBo bo) {
        PeriodRange pr = range(bo);
        Filter f = filter(bo, true);
        List<Map<String, Object>> rows = jdbc.queryForList("select cast(create_time as pg_catalog.date) as d, count(1) as c, coalesce(sum(expected_value),0) as a from ts_demand where del_flag = '0' and create_time >= ? and create_time < ?"
            + f.sql + " group by cast(create_time as pg_catalog.date) order by d", f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1))));
        Map<LocalDate, Map<String, Object>> idx = new HashMap<>();
        rows.forEach(r -> idx.put(((java.sql.Date) r.get("d")).toLocalDate(), r));
        TsInsightTrendVo vo = base(bo, pr);
        Map<String, long[]> buckets = new LinkedHashMap<>();
        Map<String, BigDecimal> amt = new LinkedHashMap<>();
        for (LocalDate d = pr.getStart(); !d.isAfter(pr.getEnd()); d = d.plusDays(1)) {
            String key = bucketKey(vo.getGranularity(), pr.getStart(), d);
            Map<String, Object> r = idx.get(d);
            buckets.computeIfAbsent(key, k -> new long[1])[0] += r == null ? 0 : num(r.get("c")).longValue();
            amt.merge(key, r == null ? BigDecimal.ZERO : dec(r.get("a")), BigDecimal::add);
        }
        vo.setX(new ArrayList<>(buckets.keySet()));
        vo.setSeries(List.of(series("新增需求", "count", buckets.values().stream().map(a -> (Number) a[0]).toList()),
            series("预期价值（元）", "amount", new ArrayList<>(amt.values()))));
        return vo;
    }

    @Override
    public List<TsInsightItemVo> typeDist(TsInsightQueryBo bo) {
        PeriodRange pr = range(bo);
        Filter f = filter(bo, false);
        List<Map<String, Object>> rows = jdbc.queryForList("select demand_type as k, count(1) as c, coalesce(sum(expected_value),0) as a from ts_demand where del_flag = '0' and create_time >= ? and create_time < ?"
            + f.sql + " group by demand_type", f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1))));
        long total = rows.stream().mapToLong(r -> num(r.get("c")).longValue()).sum();
        // 各类型转化商机数（商机 demand_id 关联到周期内该类型需求）
        List<Map<String, Object>> conv = jdbc.queryForList("select d.demand_type as k, count(1) as c from ts_opportunity o join ts_demand d on d.demand_id = o.demand_id where o.del_flag = '0' and d.del_flag = '0' and d.create_time >= ? and d.create_time < ?"
            + f.sql.replace(" and industry_code", " and d.industry_code").replace(" and demand_type", " and d.demand_type").replace(" and space_id", " and d.space_id") + " group by d.demand_type", f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1))));
        List<TsInsightItemVo> out = new ArrayList<>();
        TYPE_LABEL.forEach((code, label) -> {
            Map<String, Object> r = rows.stream().filter(x -> code.equals(x.get("k"))).findFirst().orElse(null);
            long c = r == null ? 0 : num(r.get("c")).longValue();
            long cv = conv.stream().filter(x -> code.equals(x.get("k"))).findFirst().map(x -> num(x.get("c")).longValue()).orElse(0L);
            TsInsightItemVo v = new TsInsightItemVo();
            v.setCode(code);
            v.setName(label);
            v.setCount(c);
            v.setConvertedOpps(cv);
            v.setConvertRate(c == 0 ? null : BigDecimal.valueOf(cv * 100.0 / c).setScale(1, RoundingMode.HALF_UP));
            v.setAmount(r == null ? BigDecimal.ZERO : dec(r.get("a")));
            v.setShare(total == 0 ? BigDecimal.ZERO : BigDecimal.valueOf(c * 100.0 / total).setScale(1, RoundingMode.HALF_UP));
            out.add(v);
        });
        out.sort(Comparator.comparing(TsInsightItemVo::getCount).reversed());
        for (int i = 0; i < out.size(); i++) {
            out.get(i).setRank(i + 1);
        }
        return out;
    }

    @Override
    public List<TsInsightItemVo> similarTop(TsInsightQueryBo bo) {
        PeriodRange pr = range(bo);
        Filter f = filter(bo, false);
        int top = top(bo);
        List<Map<String, Object>> rows = jdbc.queryForList("select tags, demand_name, expected_value from ts_demand where del_flag = '0' and tags is not null and tags <> '' and create_time >= ? and create_time < ?"
            + f.sql + " order by create_time desc", f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1))));
        Map<String, TsInsightItemVo> agg = new LinkedHashMap<>();
        for (Map<String, Object> r : rows) {
            for (String t : String.valueOf(r.get("tags")).split("[,，;；\\s]+")) {
                String tag = t.trim();
                if (tag.isEmpty()) {
                    continue;
                }
                TsInsightItemVo v = agg.computeIfAbsent(tag, k -> new TsInsightItemVo(k, k, 0L, BigDecimal.ZERO, null, null, null, null, null, null, null));
                v.setCount(v.getCount() + 1);
                v.setAmount(v.getAmount().add(r.get("expected_value") == null ? BigDecimal.ZERO : dec(r.get("expected_value"))));
                if (v.getExtra() == null) {
                    v.setExtra(String.valueOf(r.get("demand_name")));
                }
            }
        }
        long total = rows.size();
        List<TsInsightItemVo> out = agg.values().stream()
            .sorted(Comparator.comparing(TsInsightItemVo::getCount).reversed().thenComparing(TsInsightItemVo::getAmount, Comparator.reverseOrder()))
            .limit(top).collect(Collectors.toList());
        for (int i = 0; i < out.size(); i++) {
            out.get(i).setRank(i + 1);
            out.get(i).setShare(total == 0 ? BigDecimal.ZERO : BigDecimal.valueOf(out.get(i).getCount() * 100.0 / total).setScale(1, RoundingMode.HALF_UP));
        }
        return out;
    }

    @Override
    public TsInsightSummaryVo summary(TsInsightQueryBo bo) {
        PeriodRange pr = range(bo);
        Filter f = filter(bo, false);
        TsInsightSummaryVo vo = new TsInsightSummaryVo();
        vo.setPeriod(periodCode(bo));
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        vo.setTotalDemands(count("select count(1) from ts_demand where del_flag = '0' and create_time >= ? and create_time < ?" + f.sql, f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1)))));
        vo.setPrevDemands(count("select count(1) from ts_demand where del_flag = '0' and create_time >= ? and create_time < ?" + f.sql, f.args(ts(pr.getPrevStart()), ts(pr.getPrevEnd().plusDays(1)))));
        vo.setRatio(ratio(vo.getTotalDemands(), vo.getPrevDemands()));
        vo.setTotalExpectedValue(sum("select coalesce(sum(expected_value),0) from ts_demand where del_flag = '0' and create_time >= ? and create_time < ?" + f.sql, f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1)))));
        // 转化商机数：商机 demand_id 关联到周期内需求（过滤条件作用于需求表 d）
        vo.setConvertedOpps(count("select count(1) from ts_opportunity o join ts_demand d on d.demand_id = o.demand_id where o.del_flag = '0' and d.del_flag = '0' and d.create_time >= ? and d.create_time < ?"
            + f.sql.replace(" and industry_code", " and d.industry_code").replace(" and demand_type", " and d.demand_type").replace(" and space_id", " and d.space_id"), f.args(ts(pr.getStart()), ts(pr.getEnd().plusDays(1)))));
        vo.setConvertRate(vo.getTotalDemands() == 0 ? null : BigDecimal.valueOf(vo.getConvertedOpps() * 100.0 / vo.getTotalDemands()).setScale(1, RoundingMode.HALF_UP));
        vo.setUnclaimed(count("select count(1) from ts_demand where del_flag = '0' and demand_status = 'UNCLAIMED'" + f.sql, f.args()));
        vo.setFollowing(count("select count(1) from ts_demand where del_flag = '0' and demand_status = 'FOLLOWING'" + f.sql, f.args()));
        List<TsInsightItemVo> hot = hot(bo);
        if (!hot.isEmpty() && hot.get(0).getCount() > 0) {
            vo.setHotIndustryCode(hot.get(0).getCode());
            vo.setHotIndustryName(hot.get(0).getName());
        }
        List<TsInsightItemVo> types = typeDist(bo);
        if (!types.isEmpty() && types.get(0).getCount() > 0) {
            vo.setHotTypeCode(types.get(0).getCode());
            vo.setHotTypeName(types.get(0).getName());
        }
        List<TsInsightGapVo> gaps = gap(bo);
        gaps.stream().max(Comparator.comparing(TsInsightGapVo::getGap)).ifPresent(g -> {
            vo.setGapIndustryName(g.getIndustryName());
            vo.setGapValue(g.getGap());
        });
        // 规则模板（可复核）
        List<String> c = new ArrayList<>();
        List<String> s = new ArrayList<>();
        c.add(String.format("%s 至 %s 新增需求 %d 条、预期价值合计 %,.0f 元，%s。", pr.getStart(), pr.getEnd(), vo.getTotalDemands(), vo.getTotalExpectedValue(),
            vo.getRatio() == null ? "上期无可比数据" : vo.getRatio().signum() >= 0 ? "环比增长 " + vo.getRatio() + "%" : "环比下降 " + vo.getRatio().abs() + "%"));
        if (vo.getHotIndustryName() != null) {
            c.add("热门领域为「" + vo.getHotIndustryName() + "」（" + hot.get(0).getCount() + " 条，占比 " + hot.get(0).getShare() + "%）。");
        }
        if (vo.getHotTypeName() != null) {
            c.add("需求类型以「" + vo.getHotTypeName() + "」为主（占比 " + types.get(0).getShare() + "%）。");
        }
        if (vo.getGapIndustryName() != null && vo.getGapValue() != null && vo.getGapValue() > 0) {
            c.add("供需缺口最大的行业为「" + vo.getGapIndustryName() + "」，需求数比在架产品多 " + vo.getGapValue() + " 个。");
            s.add("建议优先在「" + vo.getGapIndustryName() + "」空间补充在架产品与解决方案，缩小供需缺口。");
        }
        if (vo.getUnclaimed() > 0) {
            s.add("当前待认领需求 " + vo.getUnclaimed() + " 条，建议客户经理在 3 个工作日内完成认领与首次跟进。");
        }
        if (vo.getRatio() != null && vo.getRatio().compareTo(BigDecimal.valueOf(-20)) < 0) {
            s.add("需求量环比明显下滑，建议结合门户访问数据排查需求入口与推广触达。");
        }
        if (s.isEmpty()) {
            s.add("各项指标平稳，建议持续关注热门领域的需求转化率。");
        }
        vo.setConclusions(c);
        vo.setSuggestions(s);
        return vo;
    }

    @Override
    public TsInsightTrendVo price(TsInsightQueryBo bo) {
        PeriodRange pr = range(bo);
        TsInsightTrendVo vo = base(bo, pr);
        List<P1OrderStatDTO> daily;
        if (bo.getProductId() != null) {
            // 单产品：仅能拿到累计交易额（Gateway 未开放按产品日统计）→ 单点序列
            BigDecimal total = orderGateway.productTradeAmount(bo.getProductId());
            vo.setGranularity("TOTAL");
            vo.setX(List.of("累计"));
            vo.setSeries(List.of(series("累计交易额（元）", "amount", List.of(total))));
            return vo;
        }
        daily = orderGateway.dailyStat(bo.getSpaceId(), pr.getStart(), pr.getEnd());
        Map<LocalDate, P1OrderStatDTO> idx = new HashMap<>();
        daily.forEach(d -> idx.put(d.getStatDate(), d));
        Map<String, BigDecimal> amt = new LinkedHashMap<>();
        Map<String, Long> cnt = new LinkedHashMap<>();
        for (LocalDate d = pr.getStart(); !d.isAfter(pr.getEnd()); d = d.plusDays(1)) {
            String key = bucketKey(vo.getGranularity(), pr.getStart(), d);
            P1OrderStatDTO s = idx.get(d);
            amt.merge(key, s == null ? BigDecimal.ZERO : s.getOrderAmount(), BigDecimal::add);
            cnt.merge(key, s == null ? 0L : s.getOrderCount(), Long::sum);
        }
        List<Number> avg = new ArrayList<>();
        amt.forEach((k, v) -> avg.add(cnt.get(k) == 0 ? BigDecimal.ZERO : v.divide(BigDecimal.valueOf(cnt.get(k)), 2, RoundingMode.HALF_UP)));
        vo.setX(new ArrayList<>(amt.keySet()));
        vo.setSeries(List.of(series("客单价（元）", "avgPrice", avg), series("交易额（元）", "amount", new ArrayList<>(amt.values())),
            series("订单数", "count", new ArrayList<>(cnt.values()))));
        return vo;
    }

    @Override
    public List<TsInsightGapVo> gap(TsInsightQueryBo bo) {
        String spaceSql = bo.getSpaceId() == null ? "" : " and d.space_id = ?";
        Object[] args = bo.getSpaceId() == null ? new Object[0] : new Object[]{bo.getSpaceId()};
        List<Map<String, Object>> dem = jdbc.queryForList("select d.industry_code as k, count(1) as c from ts_demand d where d.del_flag = '0' and d.demand_status <> 'CLOSED'" + spaceSql + " group by d.industry_code", args);
        String spaceSql2 = bo.getSpaceId() == null ? "" : " and i.space_id = ?";
        List<Map<String, Object>> prd = jdbc.queryForList("select s.industry_code as k, i.obj_type as t, count(1) as c from ts_shelf_item i join ts_space s on s.space_id = i.space_id where i.shelf_status = 'ON'" + spaceSql2 + " group by s.industry_code, i.obj_type", args);
        Map<String, Long> demMap = new HashMap<>();
        dem.forEach(r -> demMap.put((String) r.get("k"), num(r.get("c")).longValue()));
        Map<String, Long> prdMap = new HashMap<>();
        Map<String, Long> resMap = new HashMap<>();
        prd.forEach(r -> ("PRODUCT".equals(r.get("t")) ? prdMap : resMap).merge((String) r.get("k"), num(r.get("c")).longValue(), Long::sum));
        List<TsInsightGapVo> out = new ArrayList<>();
        for (IndustryEnum ind : IndustryEnum.values()) {
            if (StringUtils.isNotBlank(bo.getIndustryCode()) && !ind.getCode().equalsIgnoreCase(bo.getIndustryCode())) {
                continue;
            }
            TsInsightGapVo v = new TsInsightGapVo();
            v.setIndustryCode(ind.getCode());
            v.setIndustryName(ind.getLabel());
            v.setColor(ind.getDefaultColor());
            v.setDemandCount(demMap.getOrDefault(ind.getCode(), 0L));
            v.setShelfProductCount(prdMap.getOrDefault(ind.getCode(), 0L));
            v.setShelfResourceCount(resMap.getOrDefault(ind.getCode(), 0L));
            v.setGap(v.getDemandCount() - v.getShelfProductCount());
            v.setLevel(v.getGap() > 0 ? "SHORT" : v.getGap() == 0 ? "BALANCED" : "SURPLUS");
            out.add(v);
        }
        out.sort(Comparator.comparing(TsInsightGapVo::getGap).reversed());
        return out;
    }

    // ------------------------------------------------------------------ private

    private record Filter(String sql, List<Object> params) {
        Object[] args(Object... base) {
            List<Object> all = new ArrayList<>(Arrays.asList(base));
            all.addAll(params);
            return all.toArray();
        }
    }

    private Filter filter(TsInsightQueryBo bo, boolean includeIndustry) {
        StringBuilder sb = new StringBuilder();
        List<Object> p = new ArrayList<>();
        if (StringUtils.isNotBlank(bo.getIndustryCode())) {
            if (!IndustryEnum.isValid(bo.getIndustryCode())) {
                throw new ServiceException("行业编码不正确");
            }
            sb.append(" and industry_code = ?");
            p.add(bo.getIndustryCode().toUpperCase());
        }
        if (StringUtils.isNotBlank(bo.getDemandType())) {
            if (!TYPE_LABEL.containsKey(bo.getDemandType().toUpperCase())) {
                throw new ServiceException("需求类型不正确");
            }
            sb.append(" and demand_type = ?");
            p.add(bo.getDemandType().toUpperCase());
        }
        if (bo.getSpaceId() != null) {
            sb.append(" and space_id = ?");
            p.add(bo.getSpaceId());
        }
        return new Filter(sb.toString(), p);
    }

    private static PeriodRange range(TsInsightQueryBo bo) {
        return PeriodRange.resolve(StringUtils.defaultIfBlank(bo.getPeriod(), "30D"), bo.getStart(), bo.getEnd(), 730);
    }

    private static String periodCode(TsInsightQueryBo bo) {
        return StringUtils.defaultIfBlank(bo.getPeriod(), "30D").toUpperCase();
    }

    private static int top(TsInsightQueryBo bo) {
        int t = bo.getTop() == null ? 10 : bo.getTop();
        if (t < 1 || t > 50) {
            throw new ServiceException("Top 取值范围 1–50");
        }
        return t;
    }

    private static TsInsightTrendVo base(TsInsightQueryBo bo, PeriodRange pr) {
        TsInsightTrendVo vo = new TsInsightTrendVo();
        vo.setPeriod(periodCode(bo));
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        long days = ChronoUnit.DAYS.between(pr.getStart(), pr.getEnd()) + 1;
        vo.setGranularity(days > 120 ? "MONTH" : days > 31 ? "WEEK" : "DAY");
        return vo;
    }

    private static String bucketKey(String gran, LocalDate start, LocalDate d) {
        return switch (gran) {
            case "MONTH" -> d.toString().substring(0, 7);
            case "WEEK" -> "W" + (ChronoUnit.DAYS.between(start, d) / 7 + 1);
            default -> d.toString().substring(5);
        };
    }

    private static TsInsightTrendVo.Series series(String name, String key, List<Number> data) {
        TsInsightTrendVo.Series s = new TsInsightTrendVo.Series();
        s.setName(name);
        s.setKey(key);
        s.setData(data);
        return s;
    }

    private static Timestamp ts(LocalDate d) {
        return Timestamp.valueOf(d.atStartOfDay());
    }

    private long count(String sql, Object... args) {
        Long v = jdbc.queryForObject(sql, Long.class, args);
        return v == null ? 0L : v;
    }

    private BigDecimal sum(String sql, Object... args) {
        BigDecimal v = jdbc.queryForObject(sql, BigDecimal.class, args);
        return v == null ? BigDecimal.ZERO : v;
    }

    private static Number num(Object o) {
        return o == null ? 0L : (Number) o;
    }

    private static BigDecimal dec(Object o) {
        return o == null ? BigDecimal.ZERO : o instanceof BigDecimal b ? b : new BigDecimal(o.toString());
    }

    private static BigDecimal ratio(long cur, long prev) {
        if (prev == 0) {
            return null;
        }
        return BigDecimal.valueOf((cur - prev) * 100.0 / prev).setScale(1, RoundingMode.HALF_UP);
    }
}
