package org.dromara.trustspace.insight.service;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.dto.RoleDTO;
import org.dromara.common.core.domain.model.LoginUser;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.util.PeriodRange;
import org.dromara.trustspace.insight.domain.bo.TsPerfQueryBo;
import org.dromara.trustspace.insight.domain.vo.TsPerfBoardVo;
import org.dromara.trustspace.insight.domain.vo.TsPerfRowVo;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 业绩分析服务（P12 团队 / 渠道、P13 多维看板）：只读 ts_clue / ts_opportunity / ts_project
 * <p>
 * 口径（与 workbench / eco 一致）：线索数 = 期内创建线索；商机数 = 期内创建商机；赢单 = stage='WON' 且 sign_date 在期内；
 * 签约额 = 赢单 sign_amount 合计；输单 = stage='LOST' 且 update_time 在期内；数据范围 ALL（superadmin/ts_admin/ts_operator）/
 * DEPT（ts_dept_leader → owner_dept_id）/ SELF（其余 → owner_user_id）。SQL 遵守 08-金仓兼容清单（无 FILTER / ::cast / ILIKE）。
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsPerfService {

    private static final Set<String> ALL_SCOPE = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final List<String> STAGES = List.of("CONTACT", "CONFIRM", "QUOTE", "NEGOTIATE", "WON", "LOST");
    private static final Map<String, String> STAGE_LABEL = Map.of("CONTACT", "初步接触", "CONFIRM", "需求确认", "QUOTE", "方案报价", "NEGOTIATE", "商务谈判", "WON", "赢单", "LOST", "输单");
    private static final Map<String, String> SOURCE_LABEL = Map.of("PARTNER", "伙伴推荐", "WEBSITE", "官网咨询", "EXPO", "展会", "PHONE", "电话咨询", "REFERRAL", "客户转介", "DEMAND", "需求库转化", "OTHER", "其他");
    private static final int MAX_LIMIT = 50;
    /** 导出行数上限（统一规则，见 docs/09 W5-R4-6） */
    public static final int EXPORT_MAX_ROWS = 5000;

    private final JdbcTemplate jdbc;

    // ================================================================== 对外

    /** P12 团队业绩（按 owner_dept_id） */
    public List<TsPerfRowVo> team(TsPerfQueryBo bo) {
        Scope sc = scope(bo);
        PeriodRange pr = range(bo);
        Map<String, TsPerfRowVo> rows = new LinkedHashMap<>();
        agg(rows, sc, pr, "owner_dept_id", "DEPT");
        fillDeptNames(rows);
        List<TsPerfRowVo> out = finish(rows, limit(bo));
        // 人均产出
        for (TsPerfRowVo r : out) {
            r.setPerCapita(r.getMemberCount() == 0 ? BigDecimal.ZERO : r.getSignAmount().divide(BigDecimal.valueOf(r.getMemberCount()), 2, RoundingMode.HALF_UP));
        }
        applyTarget(out, pr, true);
        return out;
    }

    /** P12 渠道分析（按线索来源 clue_source；商机 / 赢单通过 ts_opportunity.clue_id 关联） */
    public List<TsPerfRowVo> channel(TsPerfQueryBo bo) {
        Scope sc = scope(bo);
        PeriodRange pr = range(bo);
        Map<String, TsPerfRowVo> rows = new LinkedHashMap<>();
        String owner = sc.owner;
        Object[] p = sc.params();
        // 线索
        query("select c.clue_source k, count(1) n from ts_clue c where c.del_flag = '0' and c.create_time >= ? and c.create_time < ?" + owner.replace("owner_", "c.owner_") + " group by c.clue_source",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> row(rows, k).setClueCount(rs.getLong("n")));
        // 商机（经 clue_id 归属渠道；无线索的商机归「需求库转化」或「其他」）
        query("select coalesce(c.clue_source, case when o.demand_id is not null then 'DEMAND' else 'OTHER' end) k, count(1) n, coalesce(sum(o.expected_amount),0) amt "
                + "from ts_opportunity o left join ts_clue c on c.clue_id = o.clue_id where o.del_flag = '0' and o.create_time >= ? and o.create_time < ?" + owner.replace("owner_", "o.owner_") + " group by 1",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setOppCount(rs.getLong("n"));
                r.setOppAmount(rs.getBigDecimal("amt"));
            });
        query("select coalesce(c.clue_source, case when o.demand_id is not null then 'DEMAND' else 'OTHER' end) k, count(1) n, coalesce(sum(o.sign_amount),0) amt, "
                + "avg(o.sign_date - cast(o.create_time as pg_catalog.date)) cyc from ts_opportunity o left join ts_clue c on c.clue_id = o.clue_id "
                + "where o.del_flag = '0' and o.stage = 'WON' and o.sign_date >= ? and o.sign_date <= ?" + owner.replace("owner_", "o.owner_") + " group by 1",
            concat(new Object[]{pr.getStart(), pr.getEnd()}, p), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setWonCount(rs.getLong("n"));
                r.setSignAmount(rs.getBigDecimal("amt"));
                BigDecimal cyc = rs.getBigDecimal("cyc");
                r.setAvgCycleDays(cyc == null ? null : cyc.setScale(1, RoundingMode.HALF_UP));
            });
        query("select coalesce(c.clue_source, case when o.demand_id is not null then 'DEMAND' else 'OTHER' end) k, count(1) n from ts_opportunity o left join ts_clue c on c.clue_id = o.clue_id "
                + "where o.del_flag = '0' and o.stage = 'LOST' and o.update_time >= ? and o.update_time < ?" + owner.replace("owner_", "o.owner_") + " group by 1",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> row(rows, k).setLostCount(rs.getLong("n")));
        query("select coalesce(c.clue_source, case when o.demand_id is not null then 'DEMAND' else 'OTHER' end) k, coalesce(sum(o.sign_amount),0) amt from ts_opportunity o left join ts_clue c on c.clue_id = o.clue_id "
                + "where o.del_flag = '0' and o.stage = 'WON' and o.sign_date >= ? and o.sign_date <= ?" + owner.replace("owner_", "o.owner_") + " group by 1",
            concat(new Object[]{pr.getPrevStart(), pr.getPrevEnd()}, p), (k, rs) -> row(rows, k).setPrevSignAmount(rs.getBigDecimal("amt")));
        rows.values().forEach(r -> r.setDimName(SOURCE_LABEL.getOrDefault(r.getDimValue(), r.getDimValue())));
        return finish(rows, limit(bo));
    }

    /** P12 导出（团队 / 渠道）：全量行（不受 limit 截断）+ 5000 行守卫 */
    public List<TsPerfRowVo> listForExport(TsPerfQueryBo bo, String tab) {
        TsPerfQueryBo q = new TsPerfQueryBo();
        q.setPeriod(bo.getPeriod());
        q.setStart(bo.getStart());
        q.setEnd(bo.getEnd());
        q.setDeptId(bo.getDeptId());
        q.setLimit(Integer.MAX_VALUE);
        List<TsPerfRowVo> list = "channel".equalsIgnoreCase(tab) ? channel(q) : team(q);
        if (list.size() > EXPORT_MAX_ROWS) {
            throw new ServiceException("导出结果超过 " + EXPORT_MAX_ROWS + " 行，请缩小筛选范围");
        }
        return list;
    }

    /** P13 多维看板 */
    public TsPerfBoardVo board(TsPerfQueryBo bo) {
        Scope sc = scope(bo);
        PeriodRange pr = range(bo);
        String dim = StringUtils.isBlank(bo.getDim()) ? "INDUSTRY" : bo.getDim().toUpperCase(Locale.ROOT);
        if (!Set.of("INDUSTRY", "REGION", "STAGE", "OWNER").contains(dim)) {
            throw new ServiceException("看板维度仅支持 INDUSTRY / REGION / STAGE / OWNER");
        }
        TsPerfBoardVo vo = new TsPerfBoardVo();
        vo.setScope(sc.name);
        vo.setScopeName(sc.label);
        vo.setPeriod(periodCode(bo));
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        // 汇总
        Map<String, TsPerfRowVo> tot = new LinkedHashMap<>();
        agg(tot, sc, pr, "'ALL'", "ALL");
        TsPerfRowVo total = tot.values().stream().findFirst().orElseGet(() -> row(tot, "ALL"));
        total.setDimName(sc.label);
        rates(total);
        vo.setTotal(total);
        // 维度
        Map<String, TsPerfRowVo> rows = new LinkedHashMap<>();
        switch (dim) {
            case "INDUSTRY" -> {
                agg(rows, sc, pr, "industry_code", "INDUSTRY");
                rows.values().forEach(r -> {
                    r.setDimName(IndustryEnum.labelOf(r.getDimValue()));
                    IndustryEnum ie = IndustryEnum.of(r.getDimValue());
                    r.setColor(ie == null ? null : ie.getDefaultColor());
                });
            }
            case "REGION" -> {
                aggRegion(rows, sc, pr);
            }
            case "STAGE" -> {
                aggStage(rows, sc, pr);
            }
            default -> {
                agg(rows, sc, pr, "owner_user_id", "OWNER");
                fillUserNames(rows);
            }
        }
        vo.setDim(dim);
        vo.setRows(finish(rows, limit(bo)));
        vo.setFunnel(funnel(sc, pr, total));
        vo.setTrend(trend(sc, pr));
        vo.setCross(cross(sc, pr));
        vo.setTargetAmount(targetAmount(pr));
        return vo;
    }

    // ================================================================== 聚合

    /** 通用聚合：线索 / 商机 / 赢单 / 输单 / 上期签约，按 dimExpr 分组（dimExpr 必须在三张表都存在：owner_dept_id / owner_user_id / industry_code / 常量） */
    private void agg(Map<String, TsPerfRowVo> rows, Scope sc, PeriodRange pr, String dimExpr, String dimType) {
        String owner = sc.owner;
        Object[] p = sc.params();
        query("select " + dimExpr + " k, count(1) n, count(distinct owner_user_id) m from ts_clue where del_flag = '0' and create_time >= ? and create_time < ?" + owner + " group by 1",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setClueCount(rs.getLong("n"));
                r.setMemberCount(Math.max(r.getMemberCount(), rs.getLong("m")));
            });
        query("select " + dimExpr + " k, count(1) n, coalesce(sum(expected_amount),0) amt, count(distinct owner_user_id) m from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ?" + owner + " group by 1",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setOppCount(rs.getLong("n"));
                r.setOppAmount(rs.getBigDecimal("amt"));
                r.setMemberCount(Math.max(r.getMemberCount(), rs.getLong("m")));
            });
        query("select " + dimExpr + " k, count(1) n, coalesce(sum(sign_amount),0) amt, avg(sign_date - cast(create_time as pg_catalog.date)) cyc from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?" + owner + " group by 1",
            concat(new Object[]{pr.getStart(), pr.getEnd()}, p), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setWonCount(rs.getLong("n"));
                r.setSignAmount(rs.getBigDecimal("amt"));
                BigDecimal cyc = rs.getBigDecimal("cyc");
                r.setAvgCycleDays(cyc == null ? null : cyc.setScale(1, RoundingMode.HALF_UP));
            });
        query("select " + dimExpr + " k, count(1) n from ts_opportunity where del_flag = '0' and stage = 'LOST' and update_time >= ? and update_time < ?" + owner + " group by 1",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> row(rows, k).setLostCount(rs.getLong("n")));
        query("select " + dimExpr + " k, coalesce(sum(sign_amount),0) amt from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?" + owner + " group by 1",
            concat(new Object[]{pr.getPrevStart(), pr.getPrevEnd()}, p), (k, rs) -> row(rows, k).setPrevSignAmount(rs.getBigDecimal("amt")));
        if (!"industry_code".equals(dimExpr)) {
            query("select " + dimExpr + " k, count(1) n from ts_project where del_flag = '0' and create_time >= ? and create_time < ?" + owner + " group by 1",
                concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> row(rows, k).setProjectCount(rs.getLong("n")));
        }
    }

    /** 区域维度：商机客户 → 伙伴档案 region_city（无法关联则「未知」），仅统计商机 / 赢单 */
    private void aggRegion(Map<String, TsPerfRowVo> rows, Scope sc, PeriodRange pr) {
        String owner = sc.owner.replace("owner_", "o.owner_");
        Object[] p = sc.params();
        String reg = "coalesce((select max(p.region_city) from ts_partner p where p.del_flag = '0' and p.partner_name = o.customer_name), '未知')";
        query("select " + reg + " k, count(1) n, coalesce(sum(o.expected_amount),0) amt from ts_opportunity o where o.del_flag = '0' and o.create_time >= ? and o.create_time < ?" + owner + " group by 1",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, p), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setOppCount(rs.getLong("n"));
                r.setOppAmount(rs.getBigDecimal("amt"));
            });
        query("select " + reg + " k, count(1) n, coalesce(sum(o.sign_amount),0) amt from ts_opportunity o where o.del_flag = '0' and o.stage = 'WON' and o.sign_date >= ? and o.sign_date <= ?" + owner + " group by 1",
            concat(new Object[]{pr.getStart(), pr.getEnd()}, p), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setWonCount(rs.getLong("n"));
                r.setSignAmount(rs.getBigDecimal("amt"));
            });
        query("select " + reg + " k, coalesce(sum(o.sign_amount),0) amt from ts_opportunity o where o.del_flag = '0' and o.stage = 'WON' and o.sign_date >= ? and o.sign_date <= ?" + owner + " group by 1",
            concat(new Object[]{pr.getPrevStart(), pr.getPrevEnd()}, p), (k, rs) -> row(rows, k).setPrevSignAmount(rs.getBigDecimal("amt")));
        rows.values().forEach(r -> r.setDimName(r.getDimValue()));
    }

    /** 阶段维度：期内创建商机按当前阶段分布（顺序固定） */
    private void aggStage(Map<String, TsPerfRowVo> rows, Scope sc, PeriodRange pr) {
        for (String s : STAGES) {
            TsPerfRowVo r = row(rows, s);
            r.setDimName(STAGE_LABEL.get(s));
        }
        query("select stage k, count(1) n, coalesce(sum(expected_amount),0) amt, coalesce(sum(case when stage = 'WON' then sign_amount else 0 end),0) sa from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ?" + sc.owner + " group by stage",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, sc.params()), (k, rs) -> {
                TsPerfRowVo r = row(rows, k);
                r.setOppCount(rs.getLong("n"));
                r.setOppAmount(rs.getBigDecimal("amt"));
                r.setSignAmount(rs.getBigDecimal("sa"));
                if ("WON".equals(k)) {
                    r.setWonCount(rs.getLong("n"));
                }
            });
    }

    /** 漏斗：线索 → 商机 → 方案报价及以上 → 商务谈判及以上 → 赢单 */
    private List<Map<String, Object>> funnel(Scope sc, PeriodRange pr, TsPerfRowVo total) {
        long clue = total.getClueCount();
        long opp = total.getOppCount();
        long quote = count("select count(1) from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ? and stage in ('QUOTE','NEGOTIATE','WON')" + sc.owner, concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, sc.params()));
        long nego = count("select count(1) from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ? and stage in ('NEGOTIATE','WON')" + sc.owner, concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, sc.params()));
        long won = total.getWonCount();
        long base = Math.max(clue, 1);
        List<Map<String, Object>> f = new ArrayList<>();
        f.add(step("线索", clue, base, null));
        f.add(step("商机", opp, base, null));
        f.add(step("方案报价", quote, base, null));
        f.add(step("商务谈判", nego, base, null));
        f.add(step("赢单", won, base, total.getSignAmount()));
        return f;
    }

    private static Map<String, Object> step(String name, long v, long base, BigDecimal amount) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("name", name);
        m.put("value", v);
        m.put("percent", BigDecimal.valueOf(v * 100.0 / base).setScale(1, RoundingMode.HALF_UP));
        if (amount != null) {
            m.put("amount", amount);
        }
        return m;
    }

    /** 月度趋势（最近 6 个月或周期内各月）：新增商机 / 赢单 / 签约额 */
    private List<Map<String, Object>> trend(Scope sc, PeriodRange pr) {
        LocalDate from = pr.days() >= 150 ? pr.getStart().withDayOfMonth(1) : pr.getEnd().withDayOfMonth(1).minusMonths(5);
        LocalDate to = pr.getEnd();
        Map<String, Map<String, Object>> byMonth = new LinkedHashMap<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusMonths(1)) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("label", d.toString().substring(0, 7));
            m.put("oppCount", 0L);
            m.put("wonCount", 0L);
            m.put("signAmount", BigDecimal.ZERO);
            byMonth.put(d.toString().substring(0, 7), m);
        }
        query("select to_char(create_time, 'YYYY-MM') k, count(1) n from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ?" + sc.owner + " group by to_char(create_time, 'YYYY-MM')",
            concat(new Object[]{ts(from), tsEnd(to)}, sc.params()), (k, rs) -> {
                Map<String, Object> m = byMonth.get(k);
                if (m != null) {
                    m.put("oppCount", rs.getLong("n"));
                }
            });
        query("select to_char(sign_date, 'YYYY-MM') k, count(1) n, coalesce(sum(sign_amount),0) amt from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?" + sc.owner + " group by to_char(sign_date, 'YYYY-MM')",
            concat(new Object[]{from, to}, sc.params()), (k, rs) -> {
                Map<String, Object> m = byMonth.get(k);
                if (m != null) {
                    m.put("wonCount", rs.getLong("n"));
                    m.put("signAmount", rs.getBigDecimal("amt"));
                }
            });
        return new ArrayList<>(byMonth.values());
    }

    /** 交叉：行业 × 阶段（期内创建商机数） */
    private List<Map<String, Object>> cross(Scope sc, PeriodRange pr) {
        Map<String, Map<String, Object>> byInd = new LinkedHashMap<>();
        query("select industry_code k, stage s, count(1) n from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ?" + sc.owner + " group by industry_code, stage",
            concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, sc.params()), (k, rs) -> {
                Map<String, Object> m = byInd.computeIfAbsent(k, x -> {
                    Map<String, Object> mm = new LinkedHashMap<>();
                    mm.put("industryCode", x);
                    mm.put("industryName", IndustryEnum.labelOf(x));
                    STAGES.forEach(st -> mm.put(st, 0L));
                    mm.put("total", 0L);
                    return mm;
                });
                long n = rs.getLong("n");
                m.put(rs.getString("s"), n);
                m.put("total", ((Number) m.get("total")).longValue() + n);
            });
        return byInd.values().stream().sorted((a, b) -> Long.compare(((Number) b.get("total")).longValue(), ((Number) a.get("total")).longValue())).collect(Collectors.toList());
    }

    // ================================================================== 目标达成（W6 ts_stat_target metric=sign_amount）

    private BigDecimal targetAmount(PeriodRange pr) {
        String period = pr.days() <= 31 ? "MONTH" : pr.days() <= 92 ? "QUARTER" : "YEAR";
        String value = switch (period) {
            case "MONTH" -> pr.getStart().toString().substring(0, 7);
            case "QUARTER" -> pr.getStart().getYear() + "-Q" + ((pr.getStart().getMonthValue() - 1) / 3 + 1);
            default -> String.valueOf(pr.getStart().getYear());
        };
        try {
            List<BigDecimal> v = jdbc.queryForList("select target_value from ts_stat_target where metric = 'sign_amount' and period_type = ? and period_value = ? and (space_id = 0 or space_id is null)", BigDecimal.class, period, value);
            return v.isEmpty() ? null : v.get(0);
        } catch (Exception e) {
            return null;
        }
    }

    private void applyTarget(List<TsPerfRowVo> rows, PeriodRange pr, boolean splitEvenly) {
        BigDecimal target = targetAmount(pr);
        if (target == null || target.signum() <= 0 || rows.isEmpty()) {
            return;
        }
        // 目标为空间级全局目标：按团队数均摊（无团队级目标表，口径在页面标注）
        BigDecimal each = splitEvenly ? target.divide(BigDecimal.valueOf(rows.size()), 2, RoundingMode.HALF_UP) : target;
        for (TsPerfRowVo r : rows) {
            r.setTargetAmount(each);
            r.setAttainRate(each.signum() == 0 ? null : r.getSignAmount().multiply(BigDecimal.valueOf(100)).divide(each, 1, RoundingMode.HALF_UP));
        }
    }

    // ================================================================== helpers

    private List<TsPerfRowVo> finish(Map<String, TsPerfRowVo> rows, int limit) {
        List<TsPerfRowVo> list = rows.values().stream().filter(r -> r.getClueCount() + r.getOppCount() + r.getWonCount() + r.getProjectCount() > 0 || r.getDimValue() != null && STAGES.contains(r.getDimValue()))
            .sorted(Comparator.comparing(TsPerfRowVo::getSignAmount).reversed().thenComparing(Comparator.comparing(TsPerfRowVo::getOppCount).reversed()))
            .limit(limit).collect(Collectors.toList());
        int i = 1;
        for (TsPerfRowVo r : list) {
            r.setRank(i++);
            rates(r);
        }
        return list;
    }

    private static void rates(TsPerfRowVo r) {
        r.setConvertRate(r.getClueCount() == 0 ? null : pct(r.getOppCount(), r.getClueCount()));
        long decided = r.getWonCount() + r.getLostCount();
        r.setWinRate(decided == 0 ? null : pct(r.getWonCount(), decided));
        r.setRatio(ratio(r.getSignAmount(), r.getPrevSignAmount()));
    }

    private static BigDecimal pct(long a, long b) {
        return BigDecimal.valueOf(a * 100.0 / b).setScale(1, RoundingMode.HALF_UP);
    }

    private static BigDecimal ratio(BigDecimal cur, BigDecimal prev) {
        if (prev == null || prev.signum() == 0 || cur == null) {
            return null;
        }
        return cur.subtract(prev).multiply(BigDecimal.valueOf(100)).divide(prev, 1, RoundingMode.HALF_UP);
    }

    private static TsPerfRowVo row(Map<String, TsPerfRowVo> rows, String k) {
        String key = k == null ? "未分配" : k;
        return rows.computeIfAbsent(key, x -> {
            TsPerfRowVo r = new TsPerfRowVo();
            r.setDimValue(x);
            r.setDimName(x);
            return r;
        });
    }

    private void fillDeptNames(Map<String, TsPerfRowVo> rows) {
        if (rows.isEmpty()) {
            return;
        }
        Map<String, String> names = new HashMap<>();
        jdbc.query("select dept_id, dept_name from sys_dept where del_flag = '0'", rs -> {
            names.put(rs.getString("dept_id"), rs.getString("dept_name"));
        });
        rows.values().forEach(r -> r.setDimName(names.getOrDefault(r.getDimValue(), r.getDimValue())));
    }

    private void fillUserNames(Map<String, TsPerfRowVo> rows) {
        if (rows.isEmpty()) {
            return;
        }
        Map<String, String> names = new HashMap<>();
        jdbc.query("select u.user_id, u.nick_name, d.dept_name from sys_user u left join sys_dept d on d.dept_id = u.dept_id where u.del_flag = '0'", rs -> {
            String dept = rs.getString("dept_name");
            names.put(rs.getString("user_id"), rs.getString("nick_name") + (dept == null ? "" : "（" + dept + "）"));
        });
        rows.values().forEach(r -> r.setDimName(names.getOrDefault(r.getDimValue(), r.getDimValue())));
    }

    private interface RowFn {
        void accept(String k, java.sql.ResultSet rs) throws java.sql.SQLException;
    }

    private void query(String sql, Object[] args, RowFn fn) {
        jdbc.query(sql, rs -> {
            fn.accept(rs.getString("k"), rs);
        }, args);
    }

    private long count(String sql, Object[] args) {
        Long v = jdbc.queryForObject(sql, Long.class, args);
        return v == null ? 0L : v;
    }

    private static Object[] concat(Object[] a, Object[] b) {
        Object[] out = Arrays.copyOf(a, a.length + b.length);
        System.arraycopy(b, 0, out, a.length, b.length);
        return out;
    }

    private static Timestamp ts(LocalDate d) {
        return Timestamp.valueOf(d.atStartOfDay());
    }

    private static Timestamp tsEnd(LocalDate d) {
        return Timestamp.valueOf(d.plusDays(1).atStartOfDay());
    }

    private PeriodRange range(TsPerfQueryBo bo) {
        return PeriodRange.resolve(periodCode(bo), bo.getStart(), bo.getEnd(), 731);
    }

    private static String periodCode(TsPerfQueryBo bo) {
        return StringUtils.isBlank(bo.getPeriod()) ? "THIS_MONTH" : bo.getPeriod().toUpperCase(Locale.ROOT);
    }

    private static int limit(TsPerfQueryBo bo) {
        int n = bo.getLimit() == null || bo.getLimit() <= 0 ? 20 : bo.getLimit();
        // 导出路径（listForExport）传 Integer.MAX_VALUE 表示不截断，由导出守卫把关
        return n == Integer.MAX_VALUE ? n : Math.min(n, MAX_LIMIT);
    }

    /** 数据范围（与 TsWorkbenchServiceImpl.scope 同口径）；ALL 范围下可按 deptId 收窄 */
    private Scope scope(TsPerfQueryBo bo) {
        LoginUser u = LoginHelper.getLoginUser();
        List<String> roles = u.getRoles() == null ? List.of() : u.getRoles().stream().map(RoleDTO::getRoleKey).collect(Collectors.toList());
        if (LoginHelper.isSuperAdmin() || roles.stream().anyMatch(ALL_SCOPE::contains)) {
            if (bo.getDeptId() != null) {
                return new Scope("ALL", " and owner_dept_id = ?", bo.getDeptId(), "全部（部门筛选）");
            }
            return new Scope("ALL", "", null, "全部");
        }
        if (roles.contains("ts_dept_leader") && u.getDeptId() != null) {
            return new Scope("DEPT", " and owner_dept_id = ?", u.getDeptId(), "本部门");
        }
        return new Scope("SELF", " and owner_user_id = ?", u.getUserId(), "本人");
    }

    private record Scope(String name, String owner, Long param, String label) {
        Object[] params() {
            return param == null ? new Object[0] : new Object[]{param};
        }
    }
}
