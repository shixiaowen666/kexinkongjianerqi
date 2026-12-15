package org.dromara.trustspace.insight.service;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.dto.RoleDTO;
import org.dromara.common.core.domain.model.LoginUser;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.util.PeriodRange;
import org.dromara.trustspace.insight.domain.bo.TsProjectStatQueryBo;
import org.dromara.trustspace.insight.domain.vo.TsProjectStatDrillVo;
import org.dromara.trustspace.insight.domain.vo.TsProjectStatOverviewVo;
import org.dromara.trustspace.insight.domain.vo.TsProjectStatRowVo;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 项目统计服务（P16）：只读 ts_project（+ ts_opportunity.industry_code、ts_partner.region_city 关联）
 * <p>
 * 口径：
 * - 立项时间 = ts_project.create_time 落在周期内；签约金额 = sign_amount；
 * - 终态 = DELIVERED / CLOSED / TERMINATED；延期 = 非终态 且 plan_end_date < today —— 与 W5 R4 定稿口径 `project_status IN (PENDING,IN_PROGRESS,DELAYED) AND plan_end_date < current_date` 等价（架构师 2026-12-12 核对，F-2 闭环）；
 * - 按时交付 = 终态（DELIVERED / CLOSED）且 coalesce(actual_end_date, close_time::date, update_time::date) ≤ plan_end_date；
 * - 伙伴贡献 = 客户名在 ts_partner 中存在的项目签约额占比；
 * - 数据范围 ALL / DEPT / SELF 与 workbench 一致。SQL 遵守 08-金仓兼容清单。
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsProjectStatService {

    public static final String DELAY_RULE = "延期 = 项目状态为 待启动 / 进行中 / 已延期 且 计划结束日期 < 今天（与 W5 项目管理口径一致，见 W5.md 7.1）";
    private static final Set<String> ALL_SCOPE = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final String TERMINAL = "('DELIVERED','CLOSED','TERMINATED')";
    private static final String DONE = "('DELIVERED','CLOSED')";
    private static final Map<String, String> STATUS_LABEL = new LinkedHashMap<>();
    private static final int MAX_LIMIT = 50;
    /** 导出行数上限（统一规则，见 docs/09 W5-R4-6） */
    public static final int EXPORT_MAX_ROWS = 5000;

    static {
        STATUS_LABEL.put("PENDING", "待启动");
        STATUS_LABEL.put("IN_PROGRESS", "进行中");
        STATUS_LABEL.put("DELAYED", "已延期");
        STATUS_LABEL.put("DELIVERED", "已交付");
        STATUS_LABEL.put("CLOSED", "已结项");
        STATUS_LABEL.put("TERMINATED", "已终止");
    }

    private final JdbcTemplate jdbc;

    /** 实际结束日期表达式 */
    private static final String ACTUAL_END = "coalesce(p.actual_end_date, cast(p.close_time as pg_catalog.date), cast(p.update_time as pg_catalog.date))";
    /** 行业 / 地市关联表达式 */
    private static final String IND = "coalesce((select o.industry_code from ts_opportunity o where o.opportunity_id = p.opportunity_id), 'OTHER')";
    private static final String REGION = "coalesce((select max(pt.region_city) from ts_partner pt where pt.del_flag = '0' and pt.partner_name = p.customer_name), '未知')";
    private static final String IS_PARTNER = "case when exists (select 1 from ts_partner pt where pt.del_flag = '0' and pt.partner_name = p.customer_name) then 1 else 0 end";

    // ================================================================== overview

    public TsProjectStatOverviewVo overview(TsProjectStatQueryBo bo) {
        Scope sc = scope();
        PeriodRange pr = range(bo);
        LocalDate today = LocalDate.now();
        TsProjectStatOverviewVo vo = new TsProjectStatOverviewVo();
        vo.setScope(sc.name);
        vo.setScopeName(sc.label);
        vo.setPeriod(periodCode(bo));
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        vo.setDelayRule(DELAY_RULE);
        String base = " from ts_project p where p.del_flag = '0' and p.create_time >= ? and p.create_time < ?" + sc.owner;
        Object[] args = concat(new Object[]{ts(pr.getStart()), tsEnd(pr.getEnd())}, sc.params());
        Object[] prevArgs = concat(new Object[]{ts(pr.getPrevStart()), tsEnd(pr.getPrevEnd())}, sc.params());
        jdbc.query("select count(1) n, coalesce(sum(p.sign_amount),0) amt, "
            + "sum(case when p.project_status not in " + TERMINAL + " then 1 else 0 end) act, "
            + "sum(case when p.project_status in " + DONE + " then 1 else 0 end) done, "
            + "sum(case when p.project_status in " + DONE + " and " + ACTUAL_END + " <= p.plan_end_date then 1 else 0 end) ontime, "
            + "sum(case when p.project_status not in " + TERMINAL + " and p.plan_end_date < ? then 1 else 0 end) delayed, "
            + "sum(case when p.risk_flag = '1' and p.project_status not in " + TERMINAL + " then 1 else 0 end) risk, "
            + "sum(case when p.project_status not in " + TERMINAL + " and p.plan_end_date >= ? and p.risk_flag = '0' then 1 else 0 end) healthy, "
            + "sum(" + IS_PARTNER + ") pn, coalesce(sum(case when " + IS_PARTNER + " = 1 then p.sign_amount else 0 end),0) pamt" + base,
            rs -> {
                vo.setProjectCount(rs.getLong("n"));
                vo.setSignAmount(rs.getBigDecimal("amt"));
                vo.setActiveCount(rs.getLong("act"));
                vo.setDeliveredCount(rs.getLong("done"));
                vo.setOnTimeCount(rs.getLong("ontime"));
                vo.setOnTimeRate(pct(rs.getLong("ontime"), rs.getLong("done")));
                vo.setDelayedCount(rs.getLong("delayed"));
                vo.setRiskCount(rs.getLong("risk"));
                vo.setHealthyRate(pct(rs.getLong("healthy"), rs.getLong("act")));
                vo.setPartnerProjectCount(rs.getLong("pn"));
                BigDecimal amt = rs.getBigDecimal("amt");
                vo.setPartnerShare(amt == null || amt.signum() == 0 ? null : rs.getBigDecimal("pamt").multiply(BigDecimal.valueOf(100)).divide(amt, 1, RoundingMode.HALF_UP));
            }, concat(new Object[]{Date.valueOf(today), Date.valueOf(today)}, args));
        jdbc.query("select count(1) n, coalesce(sum(p.sign_amount),0) amt" + base, rs -> {
            vo.setPrevProjectCount(rs.getLong("n"));
            vo.setPrevSignAmount(rs.getBigDecimal("amt"));
        }, prevArgs);
        // 状态分布
        Map<String, Map<String, Object>> dist = new LinkedHashMap<>();
        STATUS_LABEL.forEach((k, v) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("status", k);
            m.put("name", v);
            m.put("count", 0L);
            m.put("amount", BigDecimal.ZERO);
            dist.put(k, m);
        });
        jdbc.query("select p.project_status k, count(1) n, coalesce(sum(p.sign_amount),0) amt" + base + " group by p.project_status", rs -> {
            Map<String, Object> m = dist.computeIfAbsent(rs.getString("k"), x -> {
                Map<String, Object> mm = new LinkedHashMap<>();
                mm.put("status", x);
                mm.put("name", x);
                return mm;
            });
            m.put("count", rs.getLong("n"));
            m.put("amount", rs.getBigDecimal("amt"));
        }, args);
        vo.setStatusDist(new ArrayList<>(dist.values()));
        // 按期交付率趋势：最近 4 个季度（按实际结束所在季度）
        List<Map<String, Object>> trend = new ArrayList<>();
        LocalDate q = today.withDayOfMonth(1).minusMonths((today.getMonthValue() - 1) % 3).minusMonths(9);
        for (int i = 0; i < 4; i++) {
            LocalDate qs = q.plusMonths(3L * i);
            LocalDate qe = qs.plusMonths(3).minusDays(1);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("label", qs.getYear() + "-Q" + ((qs.getMonthValue() - 1) / 3 + 1));
            jdbc.query("select count(1) n, sum(case when " + ACTUAL_END + " <= p.plan_end_date then 1 else 0 end) ontime from ts_project p where p.del_flag = '0' and p.project_status in " + DONE
                + " and " + ACTUAL_END + " >= ? and " + ACTUAL_END + " <= ?" + sc.owner, rs -> {
                m.put("total", rs.getLong("n"));
                m.put("onTime", rs.getLong("ontime"));
                m.put("rate", pct(rs.getLong("ontime"), rs.getLong("n")));
            }, concat(new Object[]{Date.valueOf(qs), Date.valueOf(qe)}, sc.params()));
            trend.add(m);
        }
        vo.setOnTimeTrend(trend);
        return vo;
    }

    // ================================================================== drill

    public List<TsProjectStatDrillVo> drill(TsProjectStatQueryBo bo) {
        Scope sc = scope();
        PeriodRange pr = range(bo);
        String dim = StringUtils.isBlank(bo.getDim()) ? "INDUSTRY" : bo.getDim().toUpperCase(Locale.ROOT);
        String expr = switch (dim) {
            case "INDUSTRY" -> IND;
            case "REGION" -> REGION;
            case "PARTNER" -> "case when " + IS_PARTNER + " = 1 then p.customer_name else '非伙伴客户' end";
            case "TIME" -> pr.days() > 200 ? "to_char(p.create_time, 'YYYY-\"Q\"Q')" : "to_char(p.create_time, 'YYYY-MM')";
            default -> throw new ServiceException("下钻维度仅支持 INDUSTRY / REGION / PARTNER / TIME");
        };
        LocalDate today = LocalDate.now();
        List<TsProjectStatDrillVo> out = new ArrayList<>();
        jdbc.query("select " + expr + " k, count(1) n, coalesce(sum(p.sign_amount),0) amt, "
            + "sum(case when p.project_status not in " + TERMINAL + " then 1 else 0 end) act, "
            + "sum(case when p.project_status in " + DONE + " then 1 else 0 end) done, "
            + "sum(case when p.project_status in " + DONE + " and " + ACTUAL_END + " <= p.plan_end_date then 1 else 0 end) ontime, "
            + "sum(case when p.project_status not in " + TERMINAL + " and p.plan_end_date < ? then 1 else 0 end) delayed, "
            + "sum(case when p.risk_flag = '1' and p.project_status not in " + TERMINAL + " then 1 else 0 end) risk "
            + "from ts_project p where p.del_flag = '0' and p.create_time >= ? and p.create_time < ?" + sc.owner + " group by 1",
            rs -> {
                TsProjectStatDrillVo v = new TsProjectStatDrillVo();
                v.setDimValue(rs.getString("k"));
                v.setDimName("INDUSTRY".equals(dim) ? IndustryEnum.labelOf(v.getDimValue()) : v.getDimValue());
                if ("INDUSTRY".equals(dim)) {
                    IndustryEnum ie = IndustryEnum.of(v.getDimValue());
                    v.setColor(ie == null ? null : ie.getDefaultColor());
                }
                v.setProjectCount(rs.getLong("n"));
                v.setSignAmount(rs.getBigDecimal("amt"));
                v.setActiveCount(rs.getLong("act"));
                v.setDeliveredCount(rs.getLong("done"));
                v.setOnTimeCount(rs.getLong("ontime"));
                v.setOnTimeRate(pct(rs.getLong("ontime"), rs.getLong("done")));
                v.setDelayedCount(rs.getLong("delayed"));
                v.setRiskCount(rs.getLong("risk"));
                out.add(v);
            }, concat(new Object[]{Date.valueOf(today), ts(pr.getStart()), tsEnd(pr.getEnd())}, sc.params()));
        BigDecimal total = out.stream().map(TsProjectStatDrillVo::getSignAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        Comparator<TsProjectStatDrillVo> cmp = "TIME".equals(dim) ? Comparator.comparing(TsProjectStatDrillVo::getDimValue)
            : Comparator.comparing(TsProjectStatDrillVo::getSignAmount).reversed().thenComparing(Comparator.comparing(TsProjectStatDrillVo::getProjectCount).reversed());
        List<TsProjectStatDrillVo> sorted = out.stream().sorted(cmp).limit(limit(bo)).collect(Collectors.toList());
        int i = 1;
        for (TsProjectStatDrillVo v : sorted) {
            v.setRank(i++);
            v.setPercent(total.signum() == 0 ? null : v.getSignAmount().multiply(BigDecimal.valueOf(100)).divide(total, 1, RoundingMode.HALF_UP));
        }
        return sorted;
    }

    // ================================================================== risk / export

    /** 延期与风险清单（riskType=DELAYED / RISK / ALL；延期优先、按计划结束升序） */
    public List<TsProjectStatRowVo> risk(TsProjectStatQueryBo bo) {
        LocalDate today = LocalDate.now();
        String type = StringUtils.isBlank(bo.getRiskType()) ? "ALL" : bo.getRiskType().toUpperCase(Locale.ROOT);
        StringBuilder cond = new StringBuilder();
        List<Object> condArgs = new ArrayList<>();
        appendRiskCond(cond, condArgs, type, today);
        if ("ALL".equals(type) || cond.length() == 0) {
            cond.setLength(0);
            condArgs.clear();
            appendRiskCond(cond, condArgs, "ALL_RISK", today);
        }
        return rows(cond.toString(), condArgs, bo, today);
    }

    /** 导出：当前筛选（周期 / 范围 / 维度值 / 状态 / 关键字 / 清单类型）下的项目 */
    public List<TsProjectStatRowVo> listForExport(TsProjectStatQueryBo bo) {
        LocalDate today = LocalDate.now();
        StringBuilder cond = new StringBuilder();
        List<Object> condArgs = new ArrayList<>();
        if (bo.getStatusList() != null && !bo.getStatusList().isEmpty()) {
            cond.append(" and p.project_status in (").append(bo.getStatusList().stream().map(x -> "?").collect(Collectors.joining(","))).append(")");
            condArgs.addAll(bo.getStatusList());
        }
        String type = StringUtils.isBlank(bo.getRiskType()) ? "" : bo.getRiskType().toUpperCase(Locale.ROOT);
        appendRiskCond(cond, condArgs, type, today);
        List<TsProjectStatRowVo> list = rows(cond.toString(), condArgs, bo, today);
        // 导出守卫（统一规则 W5-R4-6）：超过上限不截断静默
        if (list.size() > EXPORT_MAX_ROWS) {
            throw new ServiceException("导出结果超过 " + EXPORT_MAX_ROWS + " 行，请缩小筛选范围");
        }
        return list;
    }

    private static void appendRiskCond(StringBuilder cond, List<Object> args, String type, LocalDate today) {
        switch (type) {
            case "DELAYED" -> {
                cond.append(" and p.project_status not in ").append(TERMINAL).append(" and p.plan_end_date < ?");
                args.add(Date.valueOf(today));
            }
            case "RISK" -> cond.append(" and p.risk_flag = '1' and p.project_status not in ").append(TERMINAL);
            case "ALL_RISK" -> {
                cond.append(" and p.project_status not in ").append(TERMINAL).append(" and (p.plan_end_date < ? or p.risk_flag = '1')");
                args.add(Date.valueOf(today));
            }
            default -> {
            }
        }
    }

    /** 明细查询：基础范围（周期 + 数据范围）→ 附加条件 → 关键字 → 维度值 → 排序（延期优先） */
    private List<TsProjectStatRowVo> rows(String cond, List<Object> condArgs, TsProjectStatQueryBo bo, LocalDate today) {
        Scope sc = scope();
        PeriodRange pr = range(bo);
        StringBuilder sql = new StringBuilder("select p.*, " + IND + " ind, " + REGION + " region, "
            + "(select d.dept_name from sys_dept d where d.dept_id = p.owner_dept_id) dept_name "
            + "from ts_project p where p.del_flag = '0' and p.create_time >= ? and p.create_time < ?").append(sc.owner).append(cond);
        List<Object> all = new ArrayList<>(List.of(ts(pr.getStart()), tsEnd(pr.getEnd())));
        all.addAll(Arrays.asList(sc.params()));
        all.addAll(condArgs);
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            sql.append(" and (p.project_name like ? or p.project_no like ? or p.customer_name like ?)");
            String kw = "%" + bo.getKeyword().trim() + "%";
            all.add(kw);
            all.add(kw);
            all.add(kw);
        }
        if (StringUtils.isNotBlank(bo.getDim()) && StringUtils.isNotBlank(bo.getDimValue())) {
            String dim = bo.getDim().toUpperCase(Locale.ROOT);
            switch (dim) {
                case "INDUSTRY" -> {
                    sql.append(" and ").append(IND).append(" = ?");
                    all.add(bo.getDimValue());
                }
                case "REGION" -> {
                    sql.append(" and ").append(REGION).append(" = ?");
                    all.add(bo.getDimValue());
                }
                case "PARTNER" -> {
                    sql.append(" and p.customer_name = ?");
                    all.add(bo.getDimValue());
                }
                case "TIME" -> {
                    sql.append(" and (to_char(p.create_time, 'YYYY-MM') = ? or to_char(p.create_time, 'YYYY-\"Q\"Q') = ?)");
                    all.add(bo.getDimValue());
                    all.add(bo.getDimValue());
                }
                default -> {
                }
            }
        }
        sql.append(" order by case when p.project_status not in ").append(TERMINAL).append(" and p.plan_end_date < ? then 0 else 1 end, p.plan_end_date asc, p.create_time desc");
        all.add(Date.valueOf(today));
        return jdbc.query(sql.toString(), (rs, i) -> map(rs, today), all.toArray());
    }

    private static TsProjectStatRowVo map(ResultSet rs, LocalDate today) throws SQLException {
        TsProjectStatRowVo v = new TsProjectStatRowVo();
        v.setProjectId(rs.getLong("project_id"));
        v.setProjectNo(rs.getString("project_no"));
        v.setProjectName(rs.getString("project_name"));
        v.setCustomerName(rs.getString("customer_name"));
        v.setOrderNo(rs.getString("order_no"));
        v.setIndustryCode(rs.getString("ind"));
        v.setIndustryName(IndustryEnum.labelOf(v.getIndustryCode()));
        v.setRegionCity(rs.getString("region"));
        v.setSignAmount(rs.getBigDecimal("sign_amount"));
        v.setProjectStatus(rs.getString("project_status"));
        v.setProjectStatusName(STATUS_LABEL.getOrDefault(v.getProjectStatus(), v.getProjectStatus()));
        v.setProgress(rs.getInt("progress"));
        Date ps = rs.getDate("plan_start_date");
        Date pe = rs.getDate("plan_end_date");
        Date ae = rs.getDate("actual_end_date");
        v.setPlanStartDate(ps == null ? null : ps.toLocalDate());
        v.setPlanEndDate(pe == null ? null : pe.toLocalDate());
        v.setActualEndDate(ae == null ? null : ae.toLocalDate());
        boolean terminal = Set.of("DELIVERED", "CLOSED", "TERMINATED").contains(v.getProjectStatus());
        boolean delayed = !terminal && v.getPlanEndDate() != null && v.getPlanEndDate().isBefore(today);
        v.setDelayed(delayed);
        v.setDelayedText(delayed ? "是" : "否");
        if (v.getPlanEndDate() != null) {
            LocalDate end = terminal ? (v.getActualEndDate() != null ? v.getActualEndDate() : today) : today;
            long od = ChronoUnit.DAYS.between(v.getPlanEndDate(), end);
            v.setOverdueDays(od > 0 ? od : 0L);
        }
        boolean risk = "1".equals(rs.getString("risk_flag"));
        v.setRisk(risk);
        v.setRiskText(risk ? "有风险" : "-");
        v.setRiskDesc(rs.getString("risk_desc"));
        v.setOwnerUserId(rs.getLong("owner_user_id"));
        v.setOwnerName(rs.getString("owner_name"));
        v.setOwnerDeptId(rs.getObject("owner_dept_id") == null ? null : rs.getLong("owner_dept_id"));
        v.setOwnerDeptName(rs.getString("dept_name"));
        v.setMilestoneTotal(rs.getInt("milestone_total"));
        v.setMilestoneDone(rs.getInt("milestone_done"));
        v.setMilestoneText(v.getMilestoneDone() + "/" + v.getMilestoneTotal());
        return v;
    }

    // ================================================================== helpers

    private static BigDecimal pct(long a, long b) {
        return b == 0 ? null : BigDecimal.valueOf(a * 100.0 / b).setScale(1, RoundingMode.HALF_UP);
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

    private PeriodRange range(TsProjectStatQueryBo bo) {
        return PeriodRange.resolve(periodCode(bo), bo.getStart(), bo.getEnd(), 1096);
    }

    private static String periodCode(TsProjectStatQueryBo bo) {
        return StringUtils.isBlank(bo.getPeriod()) ? "YEAR" : bo.getPeriod().toUpperCase(Locale.ROOT);
    }

    private static int limit(TsProjectStatQueryBo bo) {
        int n = bo.getLimit() == null || bo.getLimit() <= 0 ? 20 : bo.getLimit();
        return Math.min(n, MAX_LIMIT);
    }

    private Scope scope() {
        LoginUser u = LoginHelper.getLoginUser();
        List<String> roles = u.getRoles() == null ? List.of() : u.getRoles().stream().map(RoleDTO::getRoleKey).collect(Collectors.toList());
        if (LoginHelper.isSuperAdmin() || roles.stream().anyMatch(ALL_SCOPE::contains)) {
            return new Scope("ALL", "", null, "全部");
        }
        if (roles.contains("ts_dept_leader") && u.getDeptId() != null) {
            return new Scope("DEPT", " and p.owner_dept_id = ?", u.getDeptId(), "本部门");
        }
        return new Scope("SELF", " and p.owner_user_id = ?", u.getUserId(), "本人");
    }

    private record Scope(String name, String owner, Long param, String label) {
        Object[] params() {
            return param == null ? new Object[0] : new Object[]{param};
        }
    }
}
