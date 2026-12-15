package org.dromara.trustspace.workbench.service.impl;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.dto.RoleDTO;
import org.dromara.common.core.domain.model.LoginUser;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.domain.vo.TsTodoVo;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.PeriodRange;
import org.dromara.trustspace.phase1.dto.P1OrderStatDTO;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.dromara.trustspace.workbench.domain.vo.EcoWorkbenchVo;
import org.dromara.trustspace.workbench.domain.vo.MetricVo;
import org.dromara.trustspace.workbench.domain.vo.SpaceWorkbenchVo;
import org.dromara.trustspace.workbench.domain.vo.TrendPointVo;
import org.dromara.trustspace.workbench.service.ITsWorkbenchService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 工作台聚合实现：计数类用 JdbcTemplate 直查（SQL 遵守 08-金仓兼容清单：无 FILTER / 无 ::cast），一期订单经 Gateway
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsWorkbenchServiceImpl implements ITsWorkbenchService {

    private static final int TODO_LIMIT = 10;
    private static final Set<String> ALL_SCOPE = Set.of("superadmin", "ts_admin", "ts_operator");

    private final JdbcTemplate jdbc;
    private final ITsSpaceService spaceService;
    private final Phase1OrderGateway orderGateway;
    private final TodoService todoService;

    // ================================================================== 行业空间端

    @Override
    public SpaceWorkbenchVo space(Long spaceId, String period, LocalDate start, LocalDate end) {
        if (spaceId == null) {
            throw new ServiceException("请先选择空间");
        }
        TsSpace space = spaceService.getEntity(spaceId);
        if (space == null) {
            throw new ServiceException("子空间不存在");
        }
        spaceService.checkAccess(spaceId);
        PeriodRange pr = PeriodRange.resolve(period, start, end);
        Timestamp curFrom = Timestamp.valueOf(pr.getStart().atStartOfDay());
        Timestamp curTo = Timestamp.valueOf(pr.getEnd().plusDays(1).atStartOfDay());
        Timestamp prevFrom = Timestamp.valueOf(pr.getPrevStart().atStartOfDay());
        Timestamp prevTo = Timestamp.valueOf(pr.getPrevEnd().plusDays(1).atStartOfDay());

        SpaceWorkbenchVo vo = new SpaceWorkbenchVo();
        vo.setSpaceId(spaceId);
        vo.setSpaceName(space.getSpaceName());
        vo.setSpaceCode(space.getSpaceCode());
        vo.setIndustryCode(space.getIndustryCode());
        vo.setThemeColor(space.getThemeColor());
        vo.setSpaceStatus(space.getStatus());
        vo.setPeriod(period == null ? "7D" : period.toUpperCase());
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());

        long shelfRes = count("select count(1) from ts_shelf_item where space_id = ? and obj_type = 'RESOURCE' and shelf_status = 'ON'", spaceId);
        long shelfPrd = count("select count(1) from ts_shelf_item where space_id = ? and obj_type = 'PRODUCT' and shelf_status = 'ON'", spaceId);
        long pendingShelf = count("select count(1) from ts_shelf_apply where space_id = ? and audit_status = 'PENDING' and del_flag = '0'", spaceId);
        long newDemand = count("select count(1) from ts_demand where space_id = ? and del_flag = '0' and create_time >= ? and create_time < ?", spaceId, curFrom, curTo);
        long prevDemand = count("select count(1) from ts_demand where space_id = ? and del_flag = '0' and create_time >= ? and create_time < ?", spaceId, prevFrom, prevTo);
        long partners = count("select count(1) from ts_partner where space_id = ? and del_flag = '0' and coop_status = 'ACTIVE'", spaceId);
        P1OrderStatDTO cur = orderGateway.sumStat(spaceId, pr.getStart(), pr.getEnd());
        P1OrderStatDTO prev = orderGateway.sumStat(spaceId, pr.getPrevStart(), pr.getPrevEnd());

        vo.setMetrics(List.of(
            MetricVo.of("shelfResource", "已上架资源数", shelfRes, null, "COUNT", "/space-admin/shelf/manage?tab=RESOURCE", "ts:shelf:list"),
            MetricVo.of("shelfProduct", "已上架产品数", shelfPrd, null, "COUNT", "/space-admin/shelf/manage?tab=PRODUCT", "ts:shelf:list"),
            MetricVo.of("pendingShelf", "待处理上架申请", pendingShelf, null, "COUNT", "/space-admin/shelf/manage", "ts:shelfAudit:list"),
            MetricVo.of("orderCount", "累计订单数", cur.getOrderCount(), prev.getOrderCount(), "COUNT", null, null),
            MetricVo.of("orderAmount", "交易额（元）", cur.getOrderAmount(), prev.getOrderAmount(), "AMOUNT", null, null),
            MetricVo.of("newDemand", "新增需求数", newDemand, prevDemand, "COUNT", "/eco-admin/demand/library", "ts:demand:list"),
            MetricVo.of("partner", "入驻伙伴数", partners, null, "COUNT", "/space-admin/eco/partner", "ts:partner:list")
        ));
        vo.setTrend(fillDaily(pr.getStart(), pr.getEnd(), orderGateway.dailyStat(spaceId, pr.getStart(), pr.getEnd())));
        vo.setTodos(todos(TsConstants.EndType.SPACE, spaceId));
        vo.setTodoTotal(todoService.countMine(TsConstants.EndType.SPACE, spaceId));
        return vo;
    }

    // ================================================================== 生态管理端

    @Override
    public EcoWorkbenchVo eco(String period, LocalDate start, LocalDate end) {
        PeriodRange pr = PeriodRange.resolve(period == null ? "30D" : period, start, end, 730);
        Timestamp curFrom = Timestamp.valueOf(pr.getStart().atStartOfDay());
        Timestamp curTo = Timestamp.valueOf(pr.getEnd().plusDays(1).atStartOfDay());
        Timestamp prevFrom = Timestamp.valueOf(pr.getPrevStart().atStartOfDay());
        Timestamp prevTo = Timestamp.valueOf(pr.getPrevEnd().plusDays(1).atStartOfDay());

        Scope sc = scope();
        EcoWorkbenchVo vo = new EcoWorkbenchVo();
        vo.setPeriod(period == null ? "30D" : period.toUpperCase());
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        vo.setScope(sc.name);

        long clue = count("select count(1) from ts_clue where del_flag = '0' and create_time >= ? and create_time < ?" + sc.owner, args(curFrom, curTo, sc));
        long clueP = count("select count(1) from ts_clue where del_flag = '0' and create_time >= ? and create_time < ?" + sc.owner, args(prevFrom, prevTo, sc));
        long opp = count("select count(1) from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ?" + sc.owner, args(curFrom, curTo, sc));
        long oppP = count("select count(1) from ts_opportunity where del_flag = '0' and create_time >= ? and create_time < ?" + sc.owner, args(prevFrom, prevTo, sc));
        BigDecimal oppAmt = sum("select coalesce(sum(expected_amount),0) from ts_opportunity where del_flag = '0' and stage not in ('WON','LOST') and create_time >= ? and create_time < ?" + sc.owner, args(curFrom, curTo, sc));
        BigDecimal oppAmtP = sum("select coalesce(sum(expected_amount),0) from ts_opportunity where del_flag = '0' and stage not in ('WON','LOST') and create_time >= ? and create_time < ?" + sc.owner, args(prevFrom, prevTo, sc));
        long won = count("select count(1) from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?" + sc.owner, args(Date.valueOf(pr.getStart()), Date.valueOf(pr.getEnd()), sc));
        long wonP = count("select count(1) from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?" + sc.owner, args(Date.valueOf(pr.getPrevStart()), Date.valueOf(pr.getPrevEnd()), sc));
        long lost = count("select count(1) from ts_opportunity where del_flag = '0' and stage = 'LOST' and update_time >= ? and update_time < ?" + sc.owner, args(curFrom, curTo, sc));
        BigDecimal signAmt = sum("select coalesce(sum(sign_amount),0) from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?" + sc.owner, args(Date.valueOf(pr.getStart()), Date.valueOf(pr.getEnd()), sc));
        BigDecimal signAmtP = sum("select coalesce(sum(sign_amount),0) from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?" + sc.owner, args(Date.valueOf(pr.getPrevStart()), Date.valueOf(pr.getPrevEnd()), sc));
        long converted = count("select count(1) from ts_clue where del_flag = '0' and clue_status = 'CONVERTED' and create_time >= ? and create_time < ?" + sc.owner, args(curFrom, curTo, sc));
        long unclaimed = count("select count(1) from ts_demand where del_flag = '0' and demand_status = 'UNCLAIMED'");
        long projActive = count("select count(1) from ts_project where del_flag = '0' and project_status in ('PENDING','IN_PROGRESS','DELAYED')" + sc.owner.replace("create_by", "owner_user_id"), sc.params());

        BigDecimal convertRate = pct(converted, clue);
        BigDecimal winRate = pct(won, won + lost);

        vo.setMetrics(List.of(
            MetricVo.of("clue", "新增线索", clue, clueP, "COUNT", "/eco-admin/crm/clue", "ts:clue:list"),
            MetricVo.of("opportunity", "新增商机", opp, oppP, "COUNT", "/eco-admin/crm/opportunity", "ts:opportunity:list"),
            MetricVo.of("won", "赢单数", won, wonP, "COUNT", "/eco-admin/crm/opportunity?stage=WON", "ts:opportunity:list"),
            MetricVo.of("oppAmount", "在途商机金额（元）", oppAmt, oppAmtP, "AMOUNT", "/eco-admin/crm/opportunity", "ts:opportunity:list"),
            MetricVo.of("signAmount", "签约额（元）", signAmt, signAmtP, "AMOUNT", "/eco-admin/crm/opportunity?stage=WON", "ts:opportunity:list"),
            MetricVo.of("convertRate", "线索转化率（%）", convertRate, null, "PERCENT", null, null),
            MetricVo.of("winRate", "赢单率（%）", winRate, null, "PERCENT", null, null),
            MetricVo.of("demandUnclaimed", "待认领需求", unclaimed, null, "COUNT", "/eco-admin/demand/library?status=UNCLAIMED", "ts:demand:list"),
            MetricVo.of("projectActive", "在途项目", projActive, null, "COUNT", "/eco-admin/crm/project", "ts:project:list")
        ));

        // 趋势：按日线索新增数 + 当日签约额
        Map<LocalDate, TrendPointVo> m = new TreeMap<>();
        for (LocalDate d = pr.getStart(); !d.isAfter(pr.getEnd()); d = d.plusDays(1)) {
            m.put(d, new TrendPointVo(d, 0L, BigDecimal.ZERO));
        }
        jdbc.query("select cast(create_time as pg_catalog.date) d, count(1) c from ts_clue where del_flag = '0' and create_time >= ? and create_time < ?"
            + sc.owner + " group by cast(create_time as pg_catalog.date)", rs -> {
            LocalDate d = rs.getDate("d").toLocalDate();
            if (m.containsKey(d)) {
                m.get(d).setCount(rs.getLong("c"));
            }
        }, args(curFrom, curTo, sc));
        jdbc.query("select sign_date d, coalesce(sum(sign_amount),0) a from ts_opportunity where del_flag = '0' and stage = 'WON' and sign_date >= ? and sign_date <= ?"
            + sc.owner + " group by sign_date", rs -> {
            LocalDate d = rs.getDate("d").toLocalDate();
            if (m.containsKey(d)) {
                m.get(d).setAmount(rs.getBigDecimal("a"));
            }
        }, args(Date.valueOf(pr.getStart()), Date.valueOf(pr.getEnd()), sc));
        vo.setTrend(new ArrayList<>(m.values()));
        vo.setTodos(todos(TsConstants.EndType.ECO, null));
        vo.setTodoTotal(todoService.countMine(TsConstants.EndType.ECO, null));
        return vo;
    }

    // ================================================================== private

    /** 数据范围：管理员全量；部门负责人本部门（owner_dept_id）；其他本人（owner_user_id） */
    private Scope scope() {
        LoginUser u = LoginHelper.getLoginUser();
        List<String> roles = u.getRoles() == null ? List.of() : u.getRoles().stream().map(RoleDTO::getRoleKey).collect(Collectors.toList());
        if (roles.stream().anyMatch(ALL_SCOPE::contains)) {
            return new Scope("ALL", "", null);
        }
        if (roles.contains("ts_dept_leader") && u.getDeptId() != null) {
            return new Scope("DEPT", " and owner_dept_id = ?", u.getDeptId());
        }
        return new Scope("SELF", " and owner_user_id = ?", u.getUserId());
    }

    private record Scope(String name, String owner, Long param) {
        Object[] params() {
            return param == null ? new Object[0] : new Object[]{param};
        }
    }

    private Object[] args(Object a, Object b, Scope sc) {
        return sc.param == null ? new Object[]{a, b} : new Object[]{a, b, sc.param};
    }

    private long count(String sql, Object... args) {
        Long v = jdbc.queryForObject(sql, Long.class, args);
        return v == null ? 0L : v;
    }

    private BigDecimal sum(String sql, Object... args) {
        BigDecimal v = jdbc.queryForObject(sql, BigDecimal.class, args);
        return v == null ? BigDecimal.ZERO : v;
    }

    private BigDecimal pct(long num, long den) {
        if (den <= 0) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.valueOf(num).multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(den), 1, RoundingMode.HALF_UP);
    }

    private List<TrendPointVo> fillDaily(LocalDate start, LocalDate end, List<P1OrderStatDTO> stats) {
        Map<LocalDate, P1OrderStatDTO> byDay = stats == null ? Map.of()
            : stats.stream().collect(Collectors.toMap(P1OrderStatDTO::getStatDate, s -> s, (a, b) -> a));
        List<TrendPointVo> out = new ArrayList<>();
        for (LocalDate d = start; !d.isAfter(end); d = d.plusDays(1)) {
            P1OrderStatDTO s = byDay.get(d);
            out.add(new TrendPointVo(d, s == null ? 0L : Optional.ofNullable(s.getOrderCount()).orElse(0L),
                s == null ? BigDecimal.ZERO : Optional.ofNullable(s.getOrderAmount()).orElse(BigDecimal.ZERO)));
        }
        return out;
    }

    private List<TsTodoVo> todos(String endType, Long spaceId) {
        return todoService.listMine(endType, spaceId, TODO_LIMIT).stream()
            .map(t -> MapstructUtils.convert(t, TsTodoVo.class)).collect(Collectors.toList());
    }
}
