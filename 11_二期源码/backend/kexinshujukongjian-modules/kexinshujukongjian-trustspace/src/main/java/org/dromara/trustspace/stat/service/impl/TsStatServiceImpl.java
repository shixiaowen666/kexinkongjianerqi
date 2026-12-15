package org.dromara.trustspace.stat.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.constant.HttpStatus;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.util.PeriodRange;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.dromara.trustspace.phase1.dto.P1OrderStatDTO;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.dromara.trustspace.space.domain.vo.TsSpaceVo;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.dromara.trustspace.stat.domain.TsStatDaily;
import org.dromara.trustspace.stat.domain.TsStatDimDaily;
import org.dromara.trustspace.stat.domain.TsStatTarget;
import org.dromara.trustspace.stat.domain.bo.TsStatQueryBo;
import org.dromara.trustspace.stat.domain.bo.TsStatTargetBo;
import org.dromara.trustspace.stat.domain.vo.TsStatDistributionVo;
import org.dromara.trustspace.stat.domain.vo.TsStatGrowthVo;
import org.dromara.trustspace.stat.domain.vo.TsStatMetricVo;
import org.dromara.trustspace.stat.domain.vo.TsStatOverviewVo;
import org.dromara.trustspace.stat.domain.vo.TsStatRebuildVo;
import org.dromara.trustspace.stat.domain.vo.TsStatStructureVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTargetVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopItemVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopicVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTrendPointVo;
import org.dromara.trustspace.stat.mapper.TsStatDailyMapper;
import org.dromara.trustspace.stat.mapper.TsStatDimDailyMapper;
import org.dromara.trustspace.stat.mapper.TsStatTargetMapper;
import org.dromara.trustspace.stat.service.ITsStatService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.time.temporal.IsoFields;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 经营分析实现
 * <p>
 * 口径：① 读取一律取 ts_stat_daily / ts_stat_dim_daily（订单经 Gateway 写入日表，查询不直读 ts_p1_*）；
 * ② 周期 PeriodRange.resolve；③ 空间范围：管理员（superadmin / ts_admin / ts_operator）spaceId=0 为全部，其他角色强制本空间并校验成员权限（无权限 403）；
 * ④ 重算 delete-then-insert 指定日期，不清全表；⑤ SQL 遵守 08-金仓兼容清单（无 FILTER / generate_series / ::cast）。
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TsStatServiceImpl implements ITsStatService {

    private static final Set<String> ALL_SCOPE_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final int MAX_LIMIT = 50;
    private static final int DEFAULT_TOP = 10;
    private static final int MAX_STRUCTURE_DIMS = 30;
    private static final String DEFAULT_REGION = "太原市";
    private static final int GATEWAY_PAGE = 1000;
    /** P22 / P23 自定义区间上限（24 个月） */
    private static final int MAX_LONG_DAYS = 731;

    /** 指标键（驼峰）→ 中文 / 单位 / ts_stat_target.metric（下划线） */
    private static final Map<String, String[]> METRICS = new LinkedHashMap<>();

    static {
        METRICS.put("orderCount", new String[]{"订单数", "COUNT", "order_count"});
        METRICS.put("orderAmount", new String[]{"交易额（元）", "AMOUNT", "order_amount"});
        METRICS.put("activeUsers", new String[]{"活跃用户", "COUNT", "active_users"});
        METRICS.put("newDemands", new String[]{"新增需求", "COUNT", "new_demands"});
        METRICS.put("newPartners", new String[]{"新增伙伴", "COUNT", "new_partners"});
        METRICS.put("newSolutions", new String[]{"新增方案", "COUNT", "new_solutions"});
        METRICS.put("visitCount", new String[]{"访问量", "COUNT", "visit_count"});
    }

    private final TsStatDailyMapper dailyMapper;
    private final TsStatDimDailyMapper dimMapper;
    private final TsStatTargetMapper targetMapper;
    private final ITsSpaceService spaceService;
    private final Phase1OrderGateway orderGateway;
    private final JdbcTemplate jdbc;

    // ================================================================== P21 总览

    @Override
    public TsStatOverviewVo overview(TsStatQueryBo bo) {
        Long spaceId = resolveSpace(bo.getSpaceId());
        PeriodRange pr = range(bo);
        boolean yoy = "YOY".equalsIgnoreCase(bo.getCompare());
        LocalDate ps = yoy ? pr.getStart().minusYears(1) : pr.getPrevStart();
        LocalDate pe = yoy ? pr.getEnd().minusYears(1) : pr.getPrevEnd();
        TsStatTrendPointVo cur = nz(dailyMapper.sumRange(spaceId, pr.getStart(), pr.getEnd()));
        TsStatTrendPointVo prev = nz(dailyMapper.sumRange(spaceId, ps, pe));

        TsStatOverviewVo vo = new TsStatOverviewVo();
        vo.setSpaceId(spaceId);
        vo.setPeriod(periodCode(bo));
        vo.setCompare(yoy ? "YOY" : "MOM");
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        vo.setPrevStart(ps);
        vo.setPrevEnd(pe);
        vo.setLastStatDate(dailyMapper.lastStatDate(spaceId));
        String industry = null;
        if (spaceId == 0) {
            vo.setSpaceName("全部空间");
            vo.setSpaceCount(spaceService.listEffective().size());
        } else {
            TsSpaceVo s = spaceMap().get(spaceId);
            if (s != null) {
                vo.setSpaceName(s.getSpaceName());
                vo.setIndustryCode(s.getIndustryCode());
                vo.setThemeColor(s.getThemeColor());
                industry = s.getIndustryCode();
            }
            vo.setSpaceCount(1);
        }
        String demandRoute = "/eco-admin/demand/library" + (industry == null ? "" : "?industryCodes=" + industry);
        // 第 8 卡 在跟商机（台账 W6-R2-2）：stage 非终态（WON / LOST）且未删除；当期 / 上期按 create_time 落周期
        long oppCur = openOpportunities(spaceId, pr.getStart(), pr.getEnd());
        long oppPrev = openOpportunities(spaceId, ps, pe);
        vo.setMetrics(List.of(
            TsStatMetricVo.of("orderCount", "订单数", cur.getOrderCount(), prev.getOrderCount(), "COUNT", "/space-admin/shelf/manage?objType=PRODUCT", "ts:shelf:list"),
            TsStatMetricVo.of("orderAmount", "交易额（元）", cur.getOrderAmount(), prev.getOrderAmount(), "AMOUNT", "/space-admin/shelf/manage?objType=PRODUCT", "ts:shelf:list"),
            TsStatMetricVo.of("activeUsers", "活跃用户", cur.getActiveUsers(), prev.getActiveUsers(), "COUNT", null, null),
            TsStatMetricVo.of("newDemands", "新增需求", cur.getNewDemands(), prev.getNewDemands(), "COUNT", demandRoute, "ts:demand:list"),
            TsStatMetricVo.of("newPartners", "新增伙伴", cur.getNewPartners(), prev.getNewPartners(), "COUNT", "/space-admin/eco/partner", "ts:partner:list"),
            TsStatMetricVo.of("newSolutions", "新增方案", cur.getNewSolutions(), prev.getNewSolutions(), "COUNT", "/space-admin/reslib/solution", "ts:solution:list"),
            TsStatMetricVo.of("visitCount", "访问量", cur.getVisitCount(), prev.getVisitCount(), "COUNT", null, null),
            TsStatMetricVo.of("openOpportunities", "在跟商机", oppCur, oppPrev, "COUNT", "/eco-admin/crm/opportunity", "ts:opportunity:list")
        ));
        return vo;
    }

    /**
     * 在跟商机数：ts_opportunity.stage ∉ {WON, LOST}（ts_opp_stage 终态）且 del_flag='0'，create_time 落在周期内；
     * ts_opportunity 无 space_id 列，单空间按空间 industry_code 过滤（7 空间 = 7 行业一一对应）；spaceId=0 全部
     */
    private long openOpportunities(Long spaceId, LocalDate from, LocalDate to) {
        Timestamp f = Timestamp.valueOf(from.atStartOfDay());
        Timestamp t = Timestamp.valueOf(to.plusDays(1).atStartOfDay());
        String sql = "select count(1) from ts_opportunity where del_flag = '0' and stage not in ('WON','LOST') and create_time >= ? and create_time < ?";
        if (spaceId != null && spaceId != 0) {
            TsSpaceVo sp = spaceMap().get(spaceId);
            String industry = sp == null ? null : sp.getIndustryCode();
            if (industry == null) {
                return 0L;
            }
            return count(sql + " and industry_code = ?", f, t, industry);
        }
        return count(sql, f, t);
    }

    @Override
    public List<TsStatTrendPointVo> trend(TsStatQueryBo bo) {
        Long spaceId = resolveSpace(bo.getSpaceId());
        PeriodRange pr = range(bo);
        return curve(spaceId, pr.getStart(), pr.getEnd(), granularity(bo.getGranularity(), pr));
    }

    @Override
    public List<TsStatDistributionVo> distribution(TsStatQueryBo bo) {
        Long spaceId = resolveSpace(bo.getSpaceId());
        PeriodRange pr = range(bo);
        String dim = StringUtils.isBlank(bo.getDim()) ? "INDUSTRY" : bo.getDim().toUpperCase(Locale.ROOT);
        List<TsStatDistributionVo> list = switch (dim) {
            case "INDUSTRY" -> industryDistribution(spaceId, pr.getStart(), pr.getEnd());
            case "REGION" -> dimMapper.sumByDim(spaceId, "REGION", pr.getStart(), pr.getEnd());
            default -> throw new ServiceException("分布维度仅支持 INDUSTRY / REGION");
        };
        fillPercent(list);
        return list;
    }

    @Override
    public List<TsStatTopItemVo> top(TsStatQueryBo bo) {
        Long spaceId = resolveSpace(bo.getSpaceId());
        PeriodRange pr = range(bo);
        String type = StringUtils.isBlank(bo.getType()) ? "PRODUCT" : bo.getType().toUpperCase(Locale.ROOT);
        if (!"PRODUCT".equals(type) && !"PARTNER".equals(type)) {
            throw new ServiceException("排行类型仅支持 PRODUCT / PARTNER");
        }
        int limit = limit(bo.getLimit(), DEFAULT_TOP);
        List<TsStatDistributionVo> dims = dimMapper.sumByDim(spaceId, type, pr.getStart(), pr.getEnd());
        return rank(dims, "orderAmount", limit, spaceId);
    }

    // ================================================================== P22 专题

    @Override
    public TsStatTopicVo topic(TsStatQueryBo bo) {
        Long spaceId = resolveSpace(bo.getSpaceId());
        PeriodRange pr = range(bo, MAX_LONG_DAYS);
        String topic = StringUtils.isBlank(bo.getTopic()) ? "TRADE" : bo.getTopic().toUpperCase(Locale.ROOT);
        String dim = StringUtils.isBlank(bo.getDim()) ? "INDUSTRY" : bo.getDim().toUpperCase(Locale.ROOT);
        if (!Set.of("TRADE", "DEMAND", "PARTNER", "PRODUCT").contains(topic)) {
            throw new ServiceException("专题仅支持 TRADE / DEMAND / PARTNER / PRODUCT");
        }
        if (!Set.of("INDUSTRY", "REGION", "TYPE", "TIME").contains(dim)) {
            throw new ServiceException("维度仅支持 INDUSTRY / REGION / TYPE / TIME");
        }
        int limit = limit(bo.getLimit(), 20);
        String primary = switch (topic) {
            case "DEMAND" -> "demandCount";
            case "PARTNER" -> "partnerCount";
            default -> "orderAmount";
        };
        List<TsStatDistributionVo> dims;
        if ("TIME".equals(dim)) {
            dims = timeDims(spaceId, pr, topic);
        } else if ("DEMAND".equals(topic)) {
            dims = demandDims(spaceId, pr, dim);
        } else if ("PARTNER".equals(topic)) {
            dims = partnerDims(spaceId, pr, dim);
        } else {
            // TRADE / PRODUCT：行业 → 空间汇总；区域 → REGION 维表；类型 → 产品明细（PRODUCT 维表）
            dims = switch (dim) {
                case "INDUSTRY" -> industryDistribution(spaceId, pr.getStart(), pr.getEnd());
                case "REGION" -> dimMapper.sumByDim(spaceId, "REGION", pr.getStart(), pr.getEnd());
                default -> dimMapper.sumByDim(spaceId, "PRODUCT", pr.getStart(), pr.getEnd());
            };
        }
        String sortBy = StringUtils.isBlank(bo.getSortBy()) ? "AMOUNT" : bo.getSortBy().toUpperCase(Locale.ROOT);
        if (!Set.of("AMOUNT", "COUNT", "MOM").contains(sortBy)) {
            throw new ServiceException("排序方式仅支持 AMOUNT / COUNT / MOM");
        }
        // 排序键：AMOUNT → 主指标（交易 / 产品专题为交易额；需求 / 伙伴专题主指标即计数）；COUNT → 订单量（需求 / 伙伴专题仍为其计数）；MOM → 主指标环比增幅
        String sortMetric = "COUNT".equals(sortBy) && "orderAmount".equals(primary) ? "orderCount" : primary;
        List<TsStatTopItemVo> rows;
        if ("MOM".equals(sortBy)) {
            rows = rankByMom(dims, prevDims(spaceId, pr, topic, dim), primary, limit, spaceId);
        } else {
            rows = rank(dims, sortMetric, limit, spaceId);
        }
        TsStatTopicVo vo = new TsStatTopicVo();
        vo.setTopic(topic);
        vo.setDim(dim);
        vo.setSortBy(sortBy);
        vo.setPeriod(periodCode(bo));
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        vo.setPrimaryMetric(primary);
        vo.setTotalCount(dims.stream().mapToLong(d -> switch (primary) {
            case "demandCount" -> nz(d.getDemandCount());
            case "partnerCount" -> nz(d.getPartnerCount());
            default -> nz(d.getOrderCount());
        }).sum());
        vo.setTotalAmount(dims.stream().map(d -> nz(d.getOrderAmount())).reduce(BigDecimal.ZERO, BigDecimal::add));
        vo.setRows(rows);
        return vo;
    }

    // ================================================================== P23 增长

    @Override
    public TsStatGrowthVo growth(TsStatQueryBo bo) {
        Long spaceId = resolveSpace(bo.getSpaceId());
        PeriodRange pr = range(bo, MAX_LONG_DAYS);
        String metric = normalizeMetric(bo.getMetric());
        String compare = StringUtils.isBlank(bo.getCompare()) ? "MOM" : bo.getCompare().toUpperCase(Locale.ROOT);
        if (!"YOY".equals(compare) && !"MOM".equals(compare)) {
            throw new ServiceException("对比方式仅支持 YOY（同比）/ MOM（环比）");
        }
        LocalDate cs;
        LocalDate ce;
        if ("YOY".equals(compare)) {
            cs = pr.getStart().minusYears(1);
            ce = pr.getEnd().minusYears(1);
        } else {
            cs = pr.getPrevStart();
            ce = pr.getPrevEnd();
        }
        TsStatTrendPointVo cur = nz(dailyMapper.sumRange(spaceId, pr.getStart(), pr.getEnd()));
        TsStatTrendPointVo cmp = nz(dailyMapper.sumRange(spaceId, cs, ce));
        BigDecimal curV = metricValue(cur, metric);
        BigDecimal cmpV = metricValue(cmp, metric);

        TsStatGrowthVo vo = new TsStatGrowthVo();
        vo.setMetric(metric);
        vo.setMetricLabel(METRICS.get(metric)[0]);
        vo.setCompare(compare);
        vo.setPeriod(periodCode(bo));
        vo.setPeriodStart(pr.getStart());
        vo.setPeriodEnd(pr.getEnd());
        vo.setCompareStart(cs);
        vo.setCompareEnd(ce);
        vo.setCurrent(curV);
        vo.setCompareValue(cmpV);
        vo.setGrowthRate(TsStatMetricVo.ratio(curV, cmpV));

        // 目标：YEAR 周期命中年度目标；其余按覆盖月份的 MONTH 目标按天数比例折算
        resolveTarget(vo, spaceId, metric, bo, pr);

        String g = granularity(bo.getGranularity(), pr);
        vo.setCurve(curve(spaceId, pr.getStart(), pr.getEnd(), g));
        vo.setCompareCurve(curve(spaceId, cs, ce, g));

        // 拆解维度（PRD：行业 / 区域 / 伙伴 / 产品，默认行业）；行业维度来自日表可取任意指标，其余维度来自维表仅订单类指标（非订单指标回退订单数）
        String dim = StringUtils.isBlank(bo.getDim()) ? "INDUSTRY" : bo.getDim().toUpperCase(Locale.ROOT);
        if (!Set.of("INDUSTRY", "REGION", "PARTNER", "PRODUCT").contains(dim)) {
            throw new ServiceException("拆解维度仅支持 INDUSTRY / REGION / PARTNER / PRODUCT");
        }
        vo.setDim(dim);
        List<TsStatDistributionVo> contrib = "INDUSTRY".equals(dim) ? industryDistribution(spaceId, pr.getStart(), pr.getEnd())
            : dimMapper.sumByDim(spaceId, dim, pr.getStart(), pr.getEnd());
        String contribMetric = metric.startsWith("order") || "INDUSTRY".equals(dim) ? metric : "orderCount";
        vo.setContributionMetric(contribMetric);
        vo.setContribution(rank(contrib, contribMetric, MAX_STRUCTURE_DIMS, spaceId));

        // 结构变化：当期 vs 对比期（>30 维归入「其他」）
        List<TsStatDistributionVo> cmpDims = "INDUSTRY".equals(dim) ? industryDistribution(spaceId, cs, ce)
            : dimMapper.sumByDim(spaceId, dim, cs, ce);
        vo.setStructure(structure(contrib, cmpDims, contribMetric));
        return vo;
    }

    // ================================================================== 目标

    @Override
    public List<TsStatTargetVo> listTarget(Long spaceId, String periodType, String periodPrefix) {
        Long sid = resolveSpace(spaceId);
        List<TsStatTargetVo> list = targetMapper.selectVoList(Wrappers.<TsStatTarget>lambdaQuery()
            .eq(TsStatTarget::getSpaceId, sid)
            .eq(StringUtils.isNotBlank(periodType), TsStatTarget::getPeriodType, periodType)
            .likeRight(StringUtils.isNotBlank(periodPrefix), TsStatTarget::getPeriodValue, periodPrefix)
            .orderByAsc(TsStatTarget::getPeriodValue).orderByAsc(TsStatTarget::getMetric));
        Map<Long, TsSpaceVo> spaces = spaceMap();
        list.forEach(t -> t.setSpaceName(t.getSpaceId() == 0 ? "全部空间"
            : spaces.getOrDefault(t.getSpaceId(), new TsSpaceVo()).getSpaceName()));
        return list;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long saveTarget(TsStatTargetBo bo) {
        if (!isAllScope()) {
            throw new ServiceException("仅管理员可维护经营目标", HttpStatus.FORBIDDEN);
        }
        if (bo.getSpaceId() != 0 && !spaceMap().containsKey(bo.getSpaceId())) {
            throw new ServiceException("子空间不存在");
        }
        String pt = bo.getPeriodType();
        String pv = bo.getPeriodValue();
        boolean ok = ("MONTH".equals(pt) && pv.matches("\\d{4}-(0[1-9]|1[0-2])"))
            || ("QUARTER".equals(pt) && pv.matches("\\d{4}-Q[1-4]"))
            || ("YEAR".equals(pt) && pv.matches("\\d{4}"));
        if (!ok) {
            throw new ServiceException("周期值与周期类型不匹配（MONTH=YYYY-MM / QUARTER=YYYY-Qn / YEAR=YYYY）");
        }
        TsStatTarget exist = targetMapper.selectOne(Wrappers.<TsStatTarget>lambdaQuery()
            .eq(TsStatTarget::getSpaceId, bo.getSpaceId()).eq(TsStatTarget::getPeriodType, pt)
            .eq(TsStatTarget::getPeriodValue, pv).eq(TsStatTarget::getMetric, bo.getMetric()).last("limit 1"));
        if (exist == null) {
            TsStatTarget t = new TsStatTarget();
            t.setSpaceId(bo.getSpaceId());
            t.setPeriodType(pt);
            t.setPeriodValue(pv);
            t.setMetric(bo.getMetric());
            t.setTargetValue(bo.getTargetValue());
            t.setRemark(bo.getRemark());
            targetMapper.insert(t);
            return t.getTargetId();
        }
        TsStatTarget upd = new TsStatTarget();
        upd.setTargetId(exist.getTargetId());
        upd.setTargetValue(bo.getTargetValue());
        upd.setRemark(bo.getRemark());
        targetMapper.updateById(upd);
        return exist.getTargetId();
    }

    // ================================================================== 重算

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsStatRebuildVo rebuild(LocalDate date) {
        LocalDate today = LocalDate.now();
        LocalDate d = date == null ? today.minusDays(1) : date;
        if (d.isAfter(today)) {
            throw new ServiceException("重算日期不能晚于今天");
        }
        if (d.isBefore(today.minusDays(365))) {
            throw new ServiceException("仅支持重算最近 365 天");
        }
        long t0 = System.currentTimeMillis();
        Timestamp from = Timestamp.valueOf(d.atStartOfDay());
        Timestamp to = Timestamp.valueOf(d.plusDays(1).atStartOfDay());
        Date now = new Date();
        List<TsSpaceVo> spaces = spaceService.listEffective();

        dimMapper.deleteByDate(d);
        dailyMapper.deleteByDate(d);
        int dailyRows = 0;
        int dimRows = 0;
        for (TsSpaceVo s : spaces) {
            Long sid = s.getSpaceId();
            P1OrderStatDTO os = orderGateway.sumStat(sid, d, d);
            long newDemands = count("select count(1) from ts_demand where space_id = ? and del_flag = '0' and create_time >= ? and create_time < ?", sid, from, to);
            long newPartners = count("select count(1) from ts_partner where space_id = ? and del_flag = '0' and create_time >= ? and create_time < ?", sid, from, to);
            long newSolutions = count("select count(1) from ts_solution where space_id = ? and del_flag = '0' and create_time >= ? and create_time < ?", sid, from, to);
            long visit = count("select count(1) from ts_visit_log where space_id = ? and visit_time >= ? and visit_time < ?", sid, from, to);
            long active = count("select count(distinct user_id) from ts_visit_log where space_id = ? and user_id is not null and visit_time >= ? and visit_time < ?", sid, from, to);
            long shelfRes = count("select count(1) from ts_shelf_item where space_id = ? and obj_type = 'RESOURCE' and shelf_status = 'ON'", sid);
            long shelfPrd = count("select count(1) from ts_shelf_item where space_id = ? and obj_type = 'PRODUCT' and shelf_status = 'ON'", sid);

            TsStatDaily row = new TsStatDaily();
            row.setStatDate(d);
            row.setSpaceId(sid);
            row.setIndustryCode(s.getIndustryCode());
            row.setRegionCity(DEFAULT_REGION);
            row.setOrderCount(nz(os.getOrderCount()));
            row.setOrderAmount(nz(os.getOrderAmount()));
            row.setActiveUsers(active);
            row.setNewDemands(newDemands);
            row.setNewPartners(newPartners);
            row.setNewSolutions(newSolutions);
            row.setShelfResources(shelfRes);
            row.setShelfProducts(shelfPrd);
            row.setVisitCount(visit);
            row.setUpdateTime(now);
            dailyRows += dailyMapper.insertRow(row);

            // 维度：INDUSTRY（空间行业）+ REGION / PRODUCT / PARTNER（当日订单经 Gateway 分组）
            Map<String, TsStatDimDaily> dims = new LinkedHashMap<>();
            TsStatDimDaily ind = dim(d, sid, "INDUSTRY", s.getIndustryCode(), IndustryEnum.labelOf(s.getIndustryCode()), now);
            ind.setOrderCount(nz(os.getOrderCount()));
            ind.setOrderAmount(nz(os.getOrderAmount()));
            ind.setDemandCount(newDemands);
            ind.setPartnerCount(newPartners);
            dims.put("INDUSTRY|" + s.getIndustryCode(), ind);
            Map<Long, String[]> partnerBySubject = partnerBySubject(sid);
            for (P1OrderDTO o : dayOrders(sid, from, to)) {
                if ("CLOSED".equals(o.getOrderStatus())) {
                    continue;
                }
                accumulate(dims, d, sid, "REGION", StringUtils.blankToDefault(o.getRegionCity(), DEFAULT_REGION), StringUtils.blankToDefault(o.getRegionCity(), DEFAULT_REGION), o.getAmount(), now);
                if (o.getProductId() != null) {
                    accumulate(dims, d, sid, "PRODUCT", String.valueOf(o.getProductId()), o.getProductName(), o.getAmount(), now);
                }
                String[] p = o.getSellerSubject() == null ? null : partnerBySubject.get(o.getSellerSubject());
                if (p != null) {
                    TsStatDimDaily pd = accumulate(dims, d, sid, "PARTNER", p[0], p[1], o.getAmount(), now);
                    pd.setPartnerCount(1L);
                }
            }
            for (TsStatDimDaily dr : dims.values()) {
                dimRows += dimMapper.insertRow(dr);
            }
        }
        TsStatRebuildVo vo = new TsStatRebuildVo();
        vo.setStatDate(d);
        vo.setDailyRows(dailyRows);
        vo.setDimRows(dimRows);
        vo.setCostMs(System.currentTimeMillis() - t0);
        log.info("[W6] 日汇总重算完成 date={} daily={} dim={} cost={}ms", d, dailyRows, dimRows, vo.getCostMs());
        return vo;
    }

    // ================================================================== private · 范围 / 周期

    /** 空间范围：显式 spaceId 优先，其次 X-Space-Id；管理员 0 / 空 = 全部；非管理员必须有访问权限（否则 403） */
    private Long resolveSpace(Long explicit) {
        boolean admin = isAllScope();
        Long sid = explicit;
        if (sid == null) {
            sid = SpaceContext.current();
        }
        if (admin) {
            if (sid == null || sid == 0) {
                return 0L;
            }
            if (!spaceMap().containsKey(sid)) {
                throw new ServiceException("子空间不存在");
            }
            return sid;
        }
        if (sid == null || sid == 0) {
            sid = SpaceContext.current();
        }
        if (sid == null || sid == 0) {
            throw new ServiceException("请先选择空间");
        }
        try {
            spaceService.checkAccess(sid);
        } catch (ServiceException e) {
            throw new ServiceException(e.getMessage(), HttpStatus.FORBIDDEN);
        }
        return sid;
    }

    private boolean isAllScope() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(ALL_SCOPE_ROLES::contains);
    }

    private PeriodRange range(TsStatQueryBo bo) {
        return PeriodRange.resolve(periodCode(bo), bo.getStart(), bo.getEnd());
    }

    /** P22 / P23 自定义跨度 ≤24 个月（PRD） */
    private PeriodRange range(TsStatQueryBo bo, int maxDays) {
        return PeriodRange.resolve(periodCode(bo), bo.getStart(), bo.getEnd(), maxDays);
    }

    private String periodCode(TsStatQueryBo bo) {
        return StringUtils.isBlank(bo.getPeriod()) ? "30D" : bo.getPeriod().toUpperCase(Locale.ROOT);
    }

    private String granularity(String g, PeriodRange pr) {
        if (StringUtils.isNotBlank(g)) {
            String u = g.toUpperCase(Locale.ROOT);
            if (Set.of("DAY", "WEEK", "MONTH").contains(u)) {
                return u;
            }
            throw new ServiceException("粒度仅支持 DAY / WEEK / MONTH");
        }
        return pr.days() > 120 ? "MONTH" : "DAY";
    }

    private int limit(Integer limit, int def) {
        int n = limit == null || limit <= 0 ? def : limit;
        return Math.min(n, MAX_LIMIT);
    }

    private String normalizeMetric(String m) {
        if (StringUtils.isBlank(m)) {
            return "orderAmount";
        }
        for (Map.Entry<String, String[]> e : METRICS.entrySet()) {
            if (e.getKey().equalsIgnoreCase(m) || e.getValue()[2].equalsIgnoreCase(m)) {
                return e.getKey();
            }
        }
        throw new ServiceException("指标不合法：" + m);
    }

    // ================================================================== private · 聚合

    private Map<Long, TsSpaceVo> spaceMap() {
        return spaceService.listEffective().stream().collect(Collectors.toMap(TsSpaceVo::getSpaceId, Function.identity(), (a, b) -> a, LinkedHashMap::new));
    }

    /** 趋势曲线：DAY 补零；WEEK / MONTH 在 Java 聚合（避免 date_trunc 方言差异） */
    private List<TsStatTrendPointVo> curve(Long spaceId, LocalDate start, LocalDate end, String g) {
        Map<LocalDate, TsStatTrendPointVo> byDay = dailyMapper.dailyRange(spaceId, start, end).stream()
            .collect(Collectors.toMap(TsStatTrendPointVo::getDate, p -> p, (a, b) -> a));
        Map<String, TsStatTrendPointVo> out = new LinkedHashMap<>();
        for (LocalDate d = start; !d.isAfter(end); d = d.plusDays(1)) {
            String label = switch (g) {
                case "WEEK" -> d.get(IsoFields.WEEK_BASED_YEAR) + "-W" + String.format("%02d", d.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR));
                case "MONTH" -> YearMonth.from(d).toString();
                default -> d.toString();
            };
            TsStatTrendPointVo acc = out.computeIfAbsent(label, k -> {
                TsStatTrendPointVo p = new TsStatTrendPointVo();
                p.setLabel(k);
                return p;
            });
            if (acc.getDate() == null) {
                acc.setDate(d);
            }
            TsStatTrendPointVo s = byDay.get(d);
            if (s != null) {
                acc.setOrderCount(acc.getOrderCount() + nz(s.getOrderCount()));
                acc.setOrderAmount(acc.getOrderAmount().add(nz(s.getOrderAmount())));
                acc.setActiveUsers(acc.getActiveUsers() + nz(s.getActiveUsers()));
                acc.setNewDemands(acc.getNewDemands() + nz(s.getNewDemands()));
                acc.setNewPartners(acc.getNewPartners() + nz(s.getNewPartners()));
                acc.setNewSolutions(acc.getNewSolutions() + nz(s.getNewSolutions()));
                acc.setVisitCount(acc.getVisitCount() + nz(s.getVisitCount()));
            }
        }
        return new ArrayList<>(out.values());
    }

    /** 行业分布：ts_stat_daily 按空间汇总 → 合并到行业（附主题色 / 空间 ID） */
    private List<TsStatDistributionVo> industryDistribution(Long spaceId, LocalDate from, LocalDate to) {
        Map<Long, TsSpaceVo> spaces = spaceMap();
        Map<String, TsStatDistributionVo> byInd = new LinkedHashMap<>();
        for (TsStatDaily r : dailyMapper.sumBySpace(spaceId, from, to)) {
            TsSpaceVo s = spaces.get(r.getSpaceId());
            String code = s != null ? s.getIndustryCode() : r.getIndustryCode();
            TsStatDistributionVo v = byInd.computeIfAbsent(code, k -> {
                TsStatDistributionVo d = new TsStatDistributionVo();
                d.setDimValue(k);
                d.setDimName(IndustryEnum.labelOf(k));
                IndustryEnum ie = IndustryEnum.of(k);
                d.setColor(s != null && StringUtils.isNotBlank(s.getThemeColor()) ? s.getThemeColor() : ie == null ? null : ie.getDefaultColor());
                d.setSpaceId(r.getSpaceId());
                return d;
            });
            v.setOrderCount(v.getOrderCount() + nz(r.getOrderCount()));
            v.setOrderAmount(v.getOrderAmount().add(nz(r.getOrderAmount())));
            v.setDemandCount(v.getDemandCount() + nz(r.getNewDemands()));
            v.setPartnerCount(v.getPartnerCount() + nz(r.getNewPartners()));
        }
        return byInd.values().stream().sorted(Comparator.comparing(TsStatDistributionVo::getOrderAmount).reversed()).collect(Collectors.toList());
    }

    private void fillPercent(List<TsStatDistributionVo> list) {
        BigDecimal total = list.stream().map(d -> nz(d.getOrderAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean byCount = total.signum() == 0;
        long cnt = list.stream().mapToLong(d -> nz(d.getOrderCount())).sum();
        for (TsStatDistributionVo d : list) {
            d.setPercent(byCount ? pct(BigDecimal.valueOf(nz(d.getOrderCount())), BigDecimal.valueOf(cnt)) : pct(nz(d.getOrderAmount()), total));
        }
    }

    /** 上一周期的同口径维度数据（topic sortBy=MOM 用） */
    private List<TsStatDistributionVo> prevDims(Long spaceId, PeriodRange pr, String topic, String dim) {
        PeriodRange prev = new PeriodRange();
        prev.setStart(pr.getPrevStart());
        prev.setEnd(pr.getPrevEnd());
        prev.setPrevEnd(pr.getPrevStart().minusDays(1));
        prev.setPrevStart(prev.getPrevEnd().minusDays(pr.days() - 1));
        if ("TIME".equals(dim)) {
            return List.of();
        }
        if ("DEMAND".equals(topic)) {
            return demandDims(spaceId, prev, dim);
        }
        if ("PARTNER".equals(topic)) {
            return partnerDims(spaceId, prev, dim);
        }
        return switch (dim) {
            case "INDUSTRY" -> industryDistribution(spaceId, prev.getStart(), prev.getEnd());
            case "REGION" -> dimMapper.sumByDim(spaceId, "REGION", prev.getStart(), prev.getEnd());
            default -> dimMapper.sumByDim(spaceId, "PRODUCT", prev.getStart(), prev.getEnd());
        };
    }

    /** 排行（环比）：按主指标环比增幅降序；上期为 0 的排在有环比值之后（按当期值降序），占比仍按当期主指标 */
    private List<TsStatTopItemVo> rankByMom(List<TsStatDistributionVo> dims, List<TsStatDistributionVo> prev, String metric, int limit, Long spaceId) {
        Map<String, BigDecimal> prevMap = prev.stream().collect(Collectors.toMap(TsStatDistributionVo::getDimValue, d -> dimValue(d, metric), (a, b) -> a));
        List<TsStatTopItemVo> all = rank(dims, metric, Integer.MAX_VALUE, spaceId);
        for (TsStatTopItemVo r : all) {
            BigDecimal pv = prevMap.getOrDefault(r.getObjId(), BigDecimal.ZERO);
            BigDecimal cv = switch (metric) {
                case "orderCount" -> BigDecimal.valueOf(nz(r.getOrderCount()));
                case "demandCount" -> BigDecimal.valueOf(nz(r.getDemandCount()));
                case "partnerCount" -> BigDecimal.valueOf(nz(r.getPartnerCount()));
                default -> nz(r.getOrderAmount());
            };
            r.setPrevValue(pv);
            r.setMomRate(TsStatMetricVo.ratio(cv, pv));
        }
        all.sort(Comparator.comparing((TsStatTopItemVo r) -> r.getMomRate() == null ? 1 : 0)
            .thenComparing(r -> r.getMomRate() == null ? BigDecimal.ZERO : r.getMomRate(), Comparator.reverseOrder())
            .thenComparing(TsStatTopItemVo::getRank));
        List<TsStatTopItemVo> out = all.size() > limit ? new ArrayList<>(all.subList(0, limit)) : all;
        BigDecimal cum = BigDecimal.ZERO;
        int i = 1;
        for (TsStatTopItemVo r : out) {
            r.setRank(i++);
            cum = r.getPercent() == null ? cum : cum.add(r.getPercent());
            r.setCumPercent(cum.min(BigDecimal.valueOf(100)));
        }
        return out;
    }

    /** 排行：按主指标降序取前 limit，附占比 / 累计占比 / 空间名 */
    private List<TsStatTopItemVo> rank(List<TsStatDistributionVo> dims, String metric, int limit, Long spaceId) {
        Map<Long, TsSpaceVo> spaces = spaceMap();
        Function<TsStatDistributionVo, BigDecimal> val = d -> dimValue(d, metric);
        BigDecimal total = dims.stream().map(val).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<TsStatDistributionVo> sorted = dims.stream().sorted(Comparator.comparing(val).reversed()).limit(limit).collect(Collectors.toList());
        List<TsStatTopItemVo> out = new ArrayList<>();
        BigDecimal cum = BigDecimal.ZERO;
        int i = 1;
        for (TsStatDistributionVo d : sorted) {
            TsStatTopItemVo r = new TsStatTopItemVo();
            r.setRank(i++);
            r.setObjId(d.getDimValue());
            r.setObjName(StringUtils.blankToDefault(d.getDimName(), d.getDimValue()));
            Long sid = d.getSpaceId() != null ? d.getSpaceId() : spaceId;
            r.setSpaceId(sid);
            r.setIndustryCode(d.getDimValue() != null && IndustryEnum.isValid(d.getDimValue()) ? d.getDimValue() : null);
            TsSpaceVo s = sid == null || sid == 0 ? null : spaces.get(sid);
            r.setSpaceName(s != null ? s.getSpaceName() : "全部空间");
            if (r.getIndustryCode() == null && s != null) {
                r.setIndustryCode(s.getIndustryCode());
            }
            r.setOrderCount(nz(d.getOrderCount()));
            r.setOrderAmount(nz(d.getOrderAmount()));
            r.setDemandCount(nz(d.getDemandCount()));
            r.setPartnerCount(nz(d.getPartnerCount()));
            BigDecimal p = pct(val.apply(d), total);
            cum = cum == null || p == null ? null : cum.add(p);
            r.setPercent(p);
            r.setCumPercent(cum == null ? null : cum.min(BigDecimal.valueOf(100)));
            out.add(r);
        }
        return out;
    }

    private List<TsStatStructureVo> structure(List<TsStatDistributionVo> cur, List<TsStatDistributionVo> cmp, String metric) {
        Map<String, TsStatStructureVo> m = new LinkedHashMap<>();
        BigDecimal curTotal = cur.stream().map(d -> dimValue(d, metric)).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal cmpTotal = cmp.stream().map(d -> dimValue(d, metric)).reduce(BigDecimal.ZERO, BigDecimal::add);
        for (TsStatDistributionVo d : cur) {
            TsStatStructureVo s = m.computeIfAbsent(d.getDimValue(), k -> newStructure(d));
            s.setCurrent(dimValue(d, metric));
        }
        for (TsStatDistributionVo d : cmp) {
            TsStatStructureVo s = m.computeIfAbsent(d.getDimValue(), k -> newStructure(d));
            s.setCompareValue(dimValue(d, metric));
        }
        List<TsStatStructureVo> out = new ArrayList<>(m.values());
        out.sort(Comparator.comparing(TsStatStructureVo::getCurrent).reversed());
        if (out.size() > MAX_STRUCTURE_DIMS) {
            TsStatStructureVo other = new TsStatStructureVo();
            other.setDimValue("OTHER");
            other.setDimName("其他");
            for (TsStatStructureVo s : out.subList(MAX_STRUCTURE_DIMS - 1, out.size())) {
                other.setCurrent(other.getCurrent().add(s.getCurrent()));
                other.setCompareValue(other.getCompareValue().add(s.getCompareValue()));
            }
            out = new ArrayList<>(out.subList(0, MAX_STRUCTURE_DIMS - 1));
            out.add(other);
        }
        for (TsStatStructureVo s : out) {
            s.setCurrentPercent(pct(s.getCurrent(), curTotal));
            s.setComparePercent(pct(s.getCompareValue(), cmpTotal));
            s.setPercentDelta(s.getCurrentPercent() == null || s.getComparePercent() == null ? null : s.getCurrentPercent().subtract(s.getComparePercent()));
        }
        // PRD：结构变化按占比变化绝对值倒序
        out.sort(Comparator.comparing((TsStatStructureVo s) -> s.getPercentDelta() == null ? BigDecimal.ZERO : s.getPercentDelta().abs()).reversed());
        return out;
    }

    private TsStatStructureVo newStructure(TsStatDistributionVo d) {
        TsStatStructureVo s = new TsStatStructureVo();
        s.setDimValue(d.getDimValue());
        s.setDimName(StringUtils.blankToDefault(d.getDimName(), d.getDimValue()));
        return s;
    }

    /** 目标解析：YEAR → 年度目标；其他 → 覆盖月份 MONTH 目标按覆盖天数折算求和 */
    private void resolveTarget(TsStatGrowthVo vo, Long spaceId, String metric, TsStatQueryBo bo, PeriodRange pr) {
        String tm = METRICS.get(metric)[2];
        if ("YEAR".equals(periodCode(bo))) {
            String y = String.valueOf(pr.getStart().getYear());
            TsStatTarget t = targetMapper.selectOne(Wrappers.<TsStatTarget>lambdaQuery().eq(TsStatTarget::getSpaceId, spaceId)
                .eq(TsStatTarget::getPeriodType, "YEAR").eq(TsStatTarget::getPeriodValue, y).eq(TsStatTarget::getMetric, tm).last("limit 1"));
            vo.setTargetPeriodType("YEAR");
            vo.setTargetPeriodValue(y);
            vo.setTargetValue(t == null ? null : t.getTargetValue());
        } else {
            YearMonth from = YearMonth.from(pr.getStart());
            YearMonth to = YearMonth.from(pr.getEnd());
            List<String> months = new ArrayList<>();
            for (YearMonth ym = from; !ym.isAfter(to); ym = ym.plusMonths(1)) {
                months.add(ym.toString());
            }
            Map<String, BigDecimal> targets = targetMapper.selectList(Wrappers.<TsStatTarget>lambdaQuery().eq(TsStatTarget::getSpaceId, spaceId)
                    .eq(TsStatTarget::getPeriodType, "MONTH").eq(TsStatTarget::getMetric, tm).in(TsStatTarget::getPeriodValue, months))
                .stream().collect(Collectors.toMap(TsStatTarget::getPeriodValue, TsStatTarget::getTargetValue, (a, b) -> a));
            BigDecimal sum = null;
            for (YearMonth ym = from; !ym.isAfter(to); ym = ym.plusMonths(1)) {
                BigDecimal t = targets.get(ym.toString());
                if (t == null) {
                    continue;
                }
                LocalDate ms = ym.atDay(1).isBefore(pr.getStart()) ? pr.getStart() : ym.atDay(1);
                LocalDate me = ym.atEndOfMonth().isAfter(pr.getEnd()) ? pr.getEnd() : ym.atEndOfMonth();
                long covered = ChronoUnit.DAYS.between(ms, me) + 1;
                BigDecimal part = t.multiply(BigDecimal.valueOf(covered)).divide(BigDecimal.valueOf(ym.lengthOfMonth()), 2, RoundingMode.HALF_UP);
                sum = sum == null ? part : sum.add(part);
            }
            vo.setTargetPeriodType("MONTH");
            vo.setTargetPeriodValue(months.size() == 1 ? months.get(0) : months.get(0) + "~" + months.get(months.size() - 1));
            vo.setTargetValue(sum);
        }
        vo.setAchieveRate(vo.getTargetValue() == null || vo.getTargetValue().signum() == 0 ? null
            : pct(vo.getCurrent(), vo.getTargetValue()));
    }

    // ---- P22 专题的源表维度（需求 / 伙伴按创建时间落在周期内，与 ts_stat_daily.new_* 口径一致）

    private List<TsStatDistributionVo> demandDims(Long spaceId, PeriodRange pr, String dim) {
        Timestamp from = Timestamp.valueOf(pr.getStart().atStartOfDay());
        Timestamp to = Timestamp.valueOf(pr.getEnd().plusDays(1).atStartOfDay());
        String sc = spaceId == 0 ? "" : " and d.space_id = ?";
        Object[] args = spaceId == 0 ? new Object[]{from, to} : new Object[]{from, to, spaceId};
        String sql = switch (dim) {
            case "INDUSTRY" -> "select d.industry_code k, count(1) c from ts_demand d where d.del_flag = '0' and d.create_time >= ? and d.create_time < ?" + sc + " group by d.industry_code";
            case "REGION" -> "select coalesce(p.region_city, '未知') k, count(1) c from ts_demand d left join ts_partner p on p.partner_id = d.proposer_id and d.proposer_type = 'PARTNER' "
                + "where d.del_flag = '0' and d.create_time >= ? and d.create_time < ?" + sc + " group by coalesce(p.region_city, '未知')";
            default -> "select d.demand_type k, count(1) c from ts_demand d where d.del_flag = '0' and d.create_time >= ? and d.create_time < ?" + sc + " group by d.demand_type";
        };
        List<TsStatDistributionVo> out = new ArrayList<>();
        jdbc.query(sql, rs -> {
            TsStatDistributionVo v = new TsStatDistributionVo();
            v.setDimValue(rs.getString("k"));
            v.setDimName("INDUSTRY".equals(dim) ? IndustryEnum.labelOf(v.getDimValue()) : v.getDimValue());
            v.setDemandCount(rs.getLong("c"));
            if ("INDUSTRY".equals(dim)) {
                IndustryEnum ie = IndustryEnum.of(v.getDimValue());
                v.setColor(ie == null ? null : ie.getDefaultColor());
            }
            out.add(v);
        }, args);
        return out;
    }

    private List<TsStatDistributionVo> partnerDims(Long spaceId, PeriodRange pr, String dim) {
        Timestamp from = Timestamp.valueOf(pr.getStart().atStartOfDay());
        Timestamp to = Timestamp.valueOf(pr.getEnd().plusDays(1).atStartOfDay());
        String sc = spaceId == 0 ? "" : " and p.space_id = ?";
        Object[] args = spaceId == 0 ? new Object[]{from, to} : new Object[]{from, to, spaceId};
        String sql = switch (dim) {
            case "INDUSTRY" -> "select s.industry_code k, count(1) c from ts_partner p join ts_space s on s.space_id = p.space_id where p.del_flag = '0' and p.create_time >= ? and p.create_time < ?" + sc + " group by s.industry_code";
            case "REGION" -> "select coalesce(p.region_city, '未知') k, count(1) c from ts_partner p where p.del_flag = '0' and p.create_time >= ? and p.create_time < ?" + sc + " group by coalesce(p.region_city, '未知')";
            default -> "select coalesce(p.subject_type, '未知') k, count(1) c from ts_partner p where p.del_flag = '0' and p.create_time >= ? and p.create_time < ?" + sc + " group by coalesce(p.subject_type, '未知')";
        };
        List<TsStatDistributionVo> out = new ArrayList<>();
        jdbc.query(sql, rs -> {
            TsStatDistributionVo v = new TsStatDistributionVo();
            v.setDimValue(rs.getString("k"));
            v.setDimName("INDUSTRY".equals(dim) ? IndustryEnum.labelOf(v.getDimValue()) : v.getDimValue());
            v.setPartnerCount(rs.getLong("c"));
            if ("INDUSTRY".equals(dim)) {
                IndustryEnum ie = IndustryEnum.of(v.getDimValue());
                v.setColor(ie == null ? null : ie.getDefaultColor());
            }
            out.add(v);
        }, args);
        return out;
    }

    /** 时间维度：按月（≤ 90 天按周）切片，取 ts_stat_daily 各指标 */
    private List<TsStatDistributionVo> timeDims(Long spaceId, PeriodRange pr, String topic) {
        String g = pr.days() <= 90 ? "WEEK" : "MONTH";
        List<TsStatDistributionVo> out = new ArrayList<>();
        for (TsStatTrendPointVo p : curve(spaceId, pr.getStart(), pr.getEnd(), g)) {
            TsStatDistributionVo v = new TsStatDistributionVo();
            v.setDimValue(p.getLabel());
            v.setDimName(p.getLabel());
            v.setOrderCount(p.getOrderCount());
            v.setOrderAmount(p.getOrderAmount());
            v.setDemandCount(p.getNewDemands());
            v.setPartnerCount(p.getNewPartners());
            out.add(v);
        }
        return out;
    }

    // ---- 重算辅助

    private List<P1OrderDTO> dayOrders(Long spaceId, Timestamp from, Timestamp to) {
        P1PageQuery q = new P1PageQuery();
        q.setSpaceId(spaceId);
        q.setOrderFrom(from);
        q.setOrderTo(new Timestamp(to.getTime() - 1));
        q.setPageNum(1);
        q.setPageSize(GATEWAY_PAGE);
        P1Page<P1OrderDTO> page = orderGateway.page(q);
        return page == null || page.getRows() == null ? List.of() : page.getRows();
    }

    private Map<Long, String[]> partnerBySubject(Long spaceId) {
        Map<Long, String[]> m = new HashMap<>();
        jdbc.query("select subject_id, partner_id, partner_name from ts_partner where space_id = ? and del_flag = '0' and subject_id is not null", rs -> {
            m.putIfAbsent(rs.getLong("subject_id"), new String[]{String.valueOf(rs.getLong("partner_id")), rs.getString("partner_name")});
        }, spaceId);
        return m;
    }

    private TsStatDimDaily dim(LocalDate d, Long sid, String type, String value, String name, Date now) {
        TsStatDimDaily r = new TsStatDimDaily();
        r.setStatDate(d);
        r.setSpaceId(sid);
        r.setDimType(type);
        r.setDimValue(StringUtils.substring(value, 0, 60));
        r.setDimName(StringUtils.substring(name, 0, 100));
        r.setUpdateTime(now);
        return r;
    }

    private TsStatDimDaily accumulate(Map<String, TsStatDimDaily> dims, LocalDate d, Long sid, String type, String value, String name, BigDecimal amount, Date now) {
        TsStatDimDaily r = dims.computeIfAbsent(type + "|" + value, k -> dim(d, sid, type, value, name, now));
        r.setOrderCount(r.getOrderCount() + 1);
        r.setOrderAmount(r.getOrderAmount().add(nz(amount)));
        return r;
    }

    // ---- 工具

    private long count(String sql, Object... args) {
        Long v = jdbc.queryForObject(sql, Long.class, args);
        return v == null ? 0L : v;
    }

    private static long nz(Long v) {
        return v == null ? 0L : v;
    }

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private static TsStatTrendPointVo nz(TsStatTrendPointVo v) {
        return v == null ? new TsStatTrendPointVo() : v;
    }

    private static BigDecimal pct(BigDecimal num, BigDecimal den) {
        if (num == null || den == null || den.signum() == 0) {
            return null;
        }
        return num.multiply(BigDecimal.valueOf(100)).divide(den, 1, RoundingMode.HALF_UP);
    }

    private static BigDecimal metricValue(TsStatTrendPointVo p, String metric) {
        return switch (metric) {
            case "orderCount" -> BigDecimal.valueOf(nz(p.getOrderCount()));
            case "orderAmount" -> nz(p.getOrderAmount());
            case "activeUsers" -> BigDecimal.valueOf(nz(p.getActiveUsers()));
            case "newDemands" -> BigDecimal.valueOf(nz(p.getNewDemands()));
            case "newPartners" -> BigDecimal.valueOf(nz(p.getNewPartners()));
            case "newSolutions" -> BigDecimal.valueOf(nz(p.getNewSolutions()));
            case "visitCount" -> BigDecimal.valueOf(nz(p.getVisitCount()));
            default -> BigDecimal.ZERO;
        };
    }

    private static BigDecimal dimValue(TsStatDistributionVo d, String metric) {
        return switch (metric) {
            case "orderCount" -> BigDecimal.valueOf(nz(d.getOrderCount()));
            case "demandCount", "newDemands" -> BigDecimal.valueOf(nz(d.getDemandCount()));
            case "partnerCount", "newPartners" -> BigDecimal.valueOf(nz(d.getPartnerCount()));
            default -> nz(d.getOrderAmount());
        };
    }
}
