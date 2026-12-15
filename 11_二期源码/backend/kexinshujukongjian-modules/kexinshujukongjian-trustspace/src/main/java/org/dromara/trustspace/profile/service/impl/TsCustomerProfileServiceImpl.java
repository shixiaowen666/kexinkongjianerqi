package org.dromara.trustspace.profile.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.profile.domain.TsCustomerProfile;
import org.dromara.trustspace.profile.domain.bo.TsCustomerProfileQueryBo;
import org.dromara.trustspace.profile.domain.vo.TsCustomerProfileRefreshVo;
import org.dromara.trustspace.profile.domain.vo.TsCustomerProfileVo;
import org.dromara.trustspace.profile.mapper.TsCustomerProfileMapper;
import org.dromara.trustspace.profile.service.ITsCustomerProfileService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * 客户需求画像实现：聚合 W4 ts_demand / ts_demand_follow 与 W5 ts_opportunity（只读），刷新写回 ts_customer_profile
 * <p>
 * <b>标签规则（可复核）</b>，按顺序命中：
 * <ol>
 *   <li>CHURN_RISK 流失预警：最近触达距今 &gt; {@link #CHURN_IDLE_DAYS} 天，或 曾有成交 / 需求 但近 {@link #CHURN_WINDOW_DAYS} 天无任何需求、商机、跟进；</li>
 *   <li>HIGH_POTENTIAL 高潜：近 {@link #WINDOW_DAYS} 天需求数 ≥ {@link #HP_DEMAND_COUNT} 或 近 {@link #WINDOW_DAYS} 天需求 / 商机预期金额合计 ≥ {@link #HP_AMOUNT}
 *       或 存在在途商机（非 WON / LOST）且预期金额 ≥ {@link #HP_OPP_AMOUNT}；</li>
 *   <li>其余 STABLE 稳定。</li>
 * </ol>
 * 活跃度：近 30 天触点（需求 + 跟进 + 商机）≥ {@link #ACT_HIGH} → HIGH；≥ {@link #ACT_MEDIUM} → MEDIUM；否则 LOW。
 * 预算区间：取近 {@link #WINDOW_DAYS} 天需求 budget_max 的最大值分档（10 万以下 / 10-50 万 / 50-100 万 / 100 万以上）。
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TsCustomerProfileServiceImpl implements ITsCustomerProfileService {

    /** 统计窗口（天） */
    public static final int WINDOW_DAYS = 90;
    /** 流失：最近触达超过 N 天 */
    public static final int CHURN_IDLE_DAYS = 60;
    /** 流失：近 N 天无任何触点 */
    public static final int CHURN_WINDOW_DAYS = 45;
    /** 高潜：窗口期需求数阈值 */
    public static final int HP_DEMAND_COUNT = 3;
    /** 高潜：窗口期需求 + 商机预期金额阈值（元） */
    public static final BigDecimal HP_AMOUNT = new BigDecimal("500000");
    /** 高潜：在途商机预期金额阈值（元） */
    public static final BigDecimal HP_OPP_AMOUNT = new BigDecimal("300000");
    /** 活跃度阈值（近 30 天触点数） */
    public static final int ACT_HIGH = 5;
    public static final int ACT_MEDIUM = 2;

    public static final String TAG_HIGH = "HIGH_POTENTIAL";
    public static final String TAG_STABLE = "STABLE";
    public static final String TAG_CHURN = "CHURN_RISK";

    private final TsCustomerProfileMapper profileMapper;
    private final JdbcTemplate jdbc;
    private final SensitiveLogService sensitiveLogService;

    @Override
    public TableDataInfo<TsCustomerProfileVo> page(TsCustomerProfileQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsCustomerProfile> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            lqw.like(TsCustomerProfile::getCustomerName, StringUtils.substring(bo.getKeyword().trim(), 0, 50));
        }
        lqw.in(bo.getIndustryCodes() != null && !bo.getIndustryCodes().isEmpty(), TsCustomerProfile::getIndustryCode, bo.getIndustryCodes());
        lqw.in(bo.getProfileTags() != null && !bo.getProfileTags().isEmpty(), TsCustomerProfile::getProfileTag, bo.getProfileTags());
        lqw.in(bo.getActivityLevels() != null && !bo.getActivityLevels().isEmpty(), TsCustomerProfile::getActivityLevel, bo.getActivityLevels());
        lqw.eq(StringUtils.isNotBlank(bo.getBudgetRange()), TsCustomerProfile::getBudgetRange, bo.getBudgetRange());
        lqw.eq(StringUtils.isNotBlank(bo.getCompanyScale()), TsCustomerProfile::getCompanyScale, bo.getCompanyScale());
        lqw.ge(bo.getMinDemandCount() != null && bo.getMinDemandCount() > 0, TsCustomerProfile::getDemandCount, bo.getMinDemandCount());
        lqw.ge(bo.getMinDealCount() != null && bo.getMinDealCount() > 0, TsCustomerProfile::getDealCount, bo.getMinDealCount());
        String col = pageQuery.getOrderByColumn();
        boolean asc = "asc".equalsIgnoreCase(pageQuery.getIsAsc()) || "ascending".equalsIgnoreCase(pageQuery.getIsAsc());
        if (StringUtils.isNotBlank(col)) {
            switch (col) {
                case "demandCount" -> lqw.orderBy(true, asc, TsCustomerProfile::getDemandCount);
                case "demandAmount" -> lqw.orderBy(true, asc, TsCustomerProfile::getDemandAmount);
                case "dealCount" -> lqw.orderBy(true, asc, TsCustomerProfile::getDealCount);
                case "dealAmount" -> lqw.orderBy(true, asc, TsCustomerProfile::getDealAmount);
                case "lastTouchTime" -> lqw.orderBy(true, asc, TsCustomerProfile::getLastTouchTime);
                default -> lqw.orderBy(true, asc, TsCustomerProfile::getRefreshTime);
            }
            pageQuery.setOrderByColumn(null);
            pageQuery.setIsAsc(null);
        } else {
            lqw.orderByDesc(TsCustomerProfile::getDealAmount).orderByDesc(TsCustomerProfile::getDemandAmount);
        }
        Page<TsCustomerProfileVo> page = profileMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(v -> enrich(v, false));
        return TableDataInfo.build(page);
    }

    @Override
    public TsCustomerProfileVo getById(Long profileId, boolean withContacts) {
        TsCustomerProfileVo vo = profileMapper.selectVoById(profileId);
        if (vo == null) {
            throw new ServiceException("客户画像不存在");
        }
        enrich(vo, withContacts);
        if (withContacts) {
            sensitiveLogService.record("VIEW", "CUSTOMER_PROFILE", profileId, "contacts.phone", null, "查看客户联系人完整手机号");
        }
        vo.setRecentDemands(jdbc.queryForList("select demand_id as \"demandId\", demand_no as \"demandNo\", demand_name as \"demandName\", demand_type as \"demandType\", industry_code as \"industryCode\", "
            + "demand_status as \"demandStatus\", expected_value as \"expectedValue\", create_time as \"createTime\" from ts_demand where del_flag = '0' and proposer_name = ? order by create_time desc", vo.getCustomerName()));
        if (vo.getRecentDemands().size() > 10) {
            vo.setRecentDemands(vo.getRecentDemands().subList(0, 10));
        }
        vo.setRecentOpportunities(jdbc.queryForList("select opportunity_id as \"opportunityId\", opportunity_no as \"opportunityNo\", opportunity_name as \"opportunityName\", stage, expected_amount as \"expectedAmount\", "
            + "sign_amount as \"signAmount\", sign_date as \"signDate\", owner_name as \"ownerName\", create_time as \"createTime\" from ts_opportunity where del_flag = '0' and customer_name = ? order by create_time desc", vo.getCustomerName()));
        if (vo.getRecentOpportunities().size() > 10) {
            vo.setRecentOpportunities(vo.getRecentOpportunities().subList(0, 10));
        }
        vo.setRecentFollows(jdbc.queryForList("select f.follow_id as \"followId\", f.follow_type as \"followType\", f.content, f.follow_user_name as \"followUserName\", f.follow_time as \"followTime\", d.demand_name as \"demandName\" "
            + "from ts_demand_follow f join ts_demand d on d.demand_id = f.demand_id where d.del_flag = '0' and d.proposer_name = ? order by f.follow_time desc", vo.getCustomerName()));
        if (vo.getRecentFollows().size() > 10) {
            vo.setRecentFollows(vo.getRecentFollows().subList(0, 10));
        }
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsCustomerProfileRefreshVo refresh() {
        long t0 = System.currentTimeMillis();
        Date now = new Date();
        LocalDate today = LocalDate.now();
        Timestamp winFrom = Timestamp.valueOf(today.minusDays(WINDOW_DAYS).atStartOfDay());
        Timestamp act30 = Timestamp.valueOf(today.minusDays(30).atStartOfDay());
        Timestamp churnFrom = Timestamp.valueOf(today.minusDays(CHURN_WINDOW_DAYS).atStartOfDay());

        // 1) 客户集合：现有画像 ∪ 需求提出方 ∪ 商机客户
        Map<String, TsCustomerProfile> existing = new LinkedHashMap<>();
        profileMapper.selectList(Wrappers.emptyWrapper()).forEach(p -> existing.put(p.getCustomerName(), p));
        Set<String> names = new LinkedHashSet<>(existing.keySet());
        jdbc.queryForList("select distinct proposer_name from ts_demand where del_flag = '0' and proposer_name is not null", String.class).forEach(names::add);
        jdbc.queryForList("select distinct customer_name from ts_opportunity where del_flag = '0' and customer_name is not null", String.class).forEach(names::add);

        // 2) 批量聚合
        Map<String, Map<String, Object>> demAll = index(jdbc.queryForList("select proposer_name as k, count(1) as c, coalesce(sum(expected_value),0) as a, max(create_time) as t, max(budget_max) as b from ts_demand where del_flag = '0' group by proposer_name"));
        Map<String, Map<String, Object>> demWin = index(jdbc.queryForList("select proposer_name as k, count(1) as c, coalesce(sum(expected_value),0) as a, max(budget_max) as b from ts_demand where del_flag = '0' and create_time >= ? group by proposer_name", winFrom));
        Map<String, Map<String, Object>> demAct = index(jdbc.queryForList("select proposer_name as k, count(1) as c from ts_demand where del_flag = '0' and create_time >= ? group by proposer_name", act30));
        Map<String, Map<String, Object>> demChurn = index(jdbc.queryForList("select proposer_name as k, count(1) as c from ts_demand where del_flag = '0' and create_time >= ? group by proposer_name", churnFrom));
        Map<String, Map<String, Object>> won = index(jdbc.queryForList("select customer_name as k, count(1) as c, coalesce(sum(sign_amount),0) as a, max(sign_date) as t from ts_opportunity where del_flag = '0' and stage = 'WON' group by customer_name"));
        Map<String, Map<String, Object>> oppOpen = index(jdbc.queryForList("select customer_name as k, count(1) as c, coalesce(sum(expected_amount),0) as a, max(coalesce(last_push_time, update_time, create_time)) as t from ts_opportunity where del_flag = '0' and stage not in ('WON','LOST') group by customer_name"));
        Map<String, Map<String, Object>> oppAny = index(jdbc.queryForList("select customer_name as k, max(coalesce(last_push_time, update_time, create_time)) as t, max(industry_code) as ind from ts_opportunity where del_flag = '0' group by customer_name"));
        Map<String, Map<String, Object>> oppAct = index(jdbc.queryForList("select customer_name as k, count(1) as c from ts_opportunity where del_flag = '0' and coalesce(last_push_time, update_time, create_time) >= ? group by customer_name", act30));
        Map<String, Map<String, Object>> oppChurn = index(jdbc.queryForList("select customer_name as k, count(1) as c from ts_opportunity where del_flag = '0' and coalesce(last_push_time, update_time, create_time) >= ? group by customer_name", churnFrom));
        Map<String, Map<String, Object>> fol = index(jdbc.queryForList("select d.proposer_name as k, count(1) as c, max(f.follow_time) as t from ts_demand_follow f join ts_demand d on d.demand_id = f.demand_id where d.del_flag = '0' group by d.proposer_name"));
        Map<String, Map<String, Object>> folAct = index(jdbc.queryForList("select d.proposer_name as k, count(1) as c from ts_demand_follow f join ts_demand d on d.demand_id = f.demand_id where d.del_flag = '0' and f.follow_time >= ? group by d.proposer_name", act30));
        Map<String, Map<String, Object>> folChurn = index(jdbc.queryForList("select d.proposer_name as k, count(1) as c from ts_demand_follow f join ts_demand d on d.demand_id = f.demand_id where d.del_flag = '0' and f.follow_time >= ? group by d.proposer_name", churnFrom));
        Map<String, Map<String, Object>> lastFollow = new HashMap<>();
        jdbc.queryForList("select d.proposer_name as k, f.content, f.follow_type as ft, f.follow_time as t from ts_demand_follow f join ts_demand d on d.demand_id = f.demand_id where d.del_flag = '0' order by f.follow_time desc")
            .forEach(r -> lastFollow.putIfAbsent((String) r.get("k"), r));
        Map<String, List<String>> typePref = new HashMap<>();
        jdbc.queryForList("select proposer_name as k, demand_type as dt, count(1) as c from ts_demand where del_flag = '0' and create_time >= ? group by proposer_name, demand_type order by c desc", winFrom)
            .forEach(r -> typePref.computeIfAbsent((String) r.get("k"), k -> new ArrayList<>()).add((String) r.get("dt")));
        Map<String, Map<String, Object>> demInd = new HashMap<>();
        jdbc.queryForList("select proposer_name as k, industry_code as ind, max(proposer_id) as pid, max(proposer_type) as pt, max(contact_name) as cn, max(contact_phone) as cp, count(1) as c from ts_demand where del_flag = '0' group by proposer_name, industry_code order by c desc")
            .forEach(r -> demInd.putIfAbsent((String) r.get("k"), r));

        TsCustomerProfileRefreshVo result = new TsCustomerProfileRefreshVo();
        for (String name : names) {
            TsCustomerProfile p = existing.get(name);
            boolean isNew = p == null;
            if (isNew) {
                p = new TsCustomerProfile();
                p.setCustomerName(name);
            }
            Map<String, Object> dAll = demAll.get(name);
            Map<String, Object> dWin = demWin.get(name);
            Map<String, Object> w = won.get(name);
            Map<String, Object> open = oppOpen.get(name);
            int demandCount = cnt(dAll);
            BigDecimal demandAmount = amt(dAll);
            int dealCount = cnt(w);
            BigDecimal dealAmount = amt(w);
            // 行业 / 主体：优先需求最多的行业，其次商机行业
            Map<String, Object> di = demInd.get(name);
            if (di != null) {
                p.setIndustryCode((String) di.get("ind"));
                if (p.getSubjectId() == null && "CUSTOMER".equals(di.get("pt")) && di.get("pid") != null) {
                    p.setSubjectId(((Number) di.get("pid")).longValue());
                }
                if (p.getPartnerId() == null && "PARTNER".equals(di.get("pt")) && di.get("pid") != null) {
                    p.setPartnerId(((Number) di.get("pid")).longValue());
                }
                if (StringUtils.isBlank(p.getContactsJson()) && di.get("cn") != null) {
                    p.setContactsJson(JsonUtils.toJsonString(List.of(Map.of("name", di.get("cn"), "title", "联系人", "phone", String.valueOf(di.getOrDefault("cp", ""))))));
                }
            } else if (p.getIndustryCode() == null && oppAny.get(name) != null) {
                p.setIndustryCode((String) oppAny.get(name).get("ind"));
            }
            // 最近触达
            Date last = maxDate(date(dAll, "t"), date(w, "t"), date(open, "t"), date(oppAny.get(name), "t"), date(fol.get(name), "t"));
            String lastDesc = null;
            Map<String, Object> lf = lastFollow.get(name);
            if (lf != null && last != null && Objects.equals(((Date) lf.get("t")).getTime(), last.getTime())) {
                lastDesc = followLabel((String) lf.get("ft")) + "：" + StringUtils.substring((String) lf.get("content"), 0, 150);
            } else if (last != null) {
                if (date(w, "t") != null && date(w, "t").getTime() == last.getTime()) {
                    lastDesc = "商机赢单签约";
                } else if (date(dAll, "t") != null && date(dAll, "t").getTime() == last.getTime()) {
                    lastDesc = "提交新需求";
                } else {
                    lastDesc = "商机推进";
                }
            }
            // 活跃度
            int touches30 = cnt(demAct.get(name)) + cnt(oppAct.get(name)) + cnt(folAct.get(name));
            String activity = touches30 >= ACT_HIGH ? "HIGH" : touches30 >= ACT_MEDIUM ? "MEDIUM" : "LOW";
            int touchesChurn = cnt(demChurn.get(name)) + cnt(oppChurn.get(name)) + cnt(folChurn.get(name));
            long idle = last == null ? Long.MAX_VALUE : (now.getTime() - last.getTime()) / 86400000L;
            // 标签
            String tag;
            BigDecimal winAmount = amt(dWin).add(amt(open));
            if ((demandCount > 0 || dealCount > 0) && (idle > CHURN_IDLE_DAYS || touchesChurn == 0)) {
                tag = TAG_CHURN;
            } else if (cnt(dWin) >= HP_DEMAND_COUNT || winAmount.compareTo(HP_AMOUNT) >= 0 || (open != null && amt(open).compareTo(HP_OPP_AMOUNT) >= 0)) {
                tag = TAG_HIGH;
            } else {
                tag = TAG_STABLE;
            }
            // 预算
            BigDecimal budgetMax = dWin == null || dWin.get("b") == null ? (dAll == null || dAll.get("b") == null ? null : toDec(dAll.get("b"))) : toDec(dWin.get("b"));
            if (budgetMax != null) {
                p.setBudgetRange(budgetRange(budgetMax));
            } else if (p.getBudgetRange() == null) {
                p.setBudgetRange("10万以下");
            }
            List<String> prefs = typePref.get(name);
            if (prefs != null && !prefs.isEmpty()) {
                p.setTypePreference(String.join(",", prefs.subList(0, Math.min(3, prefs.size()))));
            }
            if (p.getCompanyScale() == null) {
                p.setCompanyScale(dealAmount.compareTo(new BigDecimal("1000000")) >= 0 ? "大型" : dealAmount.compareTo(new BigDecimal("300000")) >= 0 ? "中型" : "小型");
            }
            p.setDemandCount(demandCount);
            p.setDemandAmount(demandAmount);
            p.setDealCount(dealCount);
            p.setDealAmount(dealAmount);
            p.setLastTouchTime(last);
            p.setLastTouchDesc(lastDesc);
            p.setActivityLevel(activity);
            p.setProfileTag(tag);
            p.setRefreshTime(now);
            if (isNew) {
                profileMapper.insert(p);
                result.setInserted(result.getInserted() + 1);
            } else {
                profileMapper.updateById(p);
                result.setUpdated(result.getUpdated() + 1);
            }
            switch (tag) {
                case TAG_HIGH -> result.setHighPotential(result.getHighPotential() + 1);
                case TAG_CHURN -> result.setChurnRisk(result.getChurnRisk() + 1);
                default -> result.setStable(result.getStable() + 1);
            }
        }
        result.setTotal(names.size());
        result.setRefreshTime(now);
        result.setCostMs(System.currentTimeMillis() - t0);
        log.info("[W7] 客户画像刷新完成：total={} inserted={} updated={} HP={} STABLE={} CHURN={} cost={}ms", result.getTotal(), result.getInserted(),
            result.getUpdated(), result.getHighPotential(), result.getStable(), result.getChurnRisk(), result.getCostMs());
        return result;
    }

    // ------------------------------------------------------------------ private

    private void enrich(TsCustomerProfileVo vo, boolean fullPhone) {
        vo.setIndustryName(IndustryEnum.labelOf(vo.getIndustryCode()));
        if (StringUtils.isNotBlank(vo.getTypePreference())) {
            vo.setTypePreferenceList(Arrays.asList(vo.getTypePreference().split(",")));
        }
        if (vo.getLastTouchTime() != null) {
            vo.setIdleDays((System.currentTimeMillis() - vo.getLastTouchTime().getTime()) / 86400000L);
        }
        if (StringUtils.isNotBlank(vo.getContactsJson())) {
            try {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> cs = JsonUtils.parseArray(vo.getContactsJson(), (Class<Map<String, Object>>) (Class<?>) Map.class);
                List<Map<String, Object>> out = new ArrayList<>();
                for (Map<String, Object> c : cs) {
                    Map<String, Object> m = new LinkedHashMap<>(c);
                    Object phone = m.get("phone");
                    if (!fullPhone && phone != null) {
                        m.put("phone", MaskUtils.phone(String.valueOf(phone)));
                    }
                    out.add(m);
                }
                vo.setContacts(out);
            } catch (Exception ignore) {
                vo.setContacts(List.of());
            }
        }
        vo.setContactsJson(null);
        vo.setTagReason(tagReason(vo));
    }

    private static String tagReason(TsCustomerProfileVo vo) {
        if (vo.getProfileTag() == null) {
            return null;
        }
        return switch (vo.getProfileTag()) {
            case TAG_CHURN -> "最近触达距今 " + (vo.getIdleDays() == null ? "-" : vo.getIdleDays()) + " 天（阈值 " + CHURN_IDLE_DAYS + " 天）或近 " + CHURN_WINDOW_DAYS + " 天无需求 / 商机 / 跟进";
            case TAG_HIGH -> "近 " + WINDOW_DAYS + " 天需求 ≥ " + HP_DEMAND_COUNT + " 条，或需求 + 在途商机金额 ≥ " + HP_AMOUNT.toPlainString() + " 元，或在途商机 ≥ " + HP_OPP_AMOUNT.toPlainString() + " 元";
            default -> "未命中流失预警与高潜规则";
        };
    }

    private static Map<String, Map<String, Object>> index(List<Map<String, Object>> rows) {
        Map<String, Map<String, Object>> m = new HashMap<>();
        rows.forEach(r -> {
            if (r.get("k") != null) {
                m.put(String.valueOf(r.get("k")), r);
            }
        });
        return m;
    }

    private static int cnt(Map<String, Object> r) {
        return r == null || r.get("c") == null ? 0 : ((Number) r.get("c")).intValue();
    }

    private static BigDecimal amt(Map<String, Object> r) {
        return r == null || r.get("a") == null ? BigDecimal.ZERO : toDec(r.get("a"));
    }

    private static BigDecimal toDec(Object o) {
        return o instanceof BigDecimal b ? b : new BigDecimal(o.toString());
    }

    private static Date date(Map<String, Object> r, String k) {
        if (r == null || r.get(k) == null) {
            return null;
        }
        Object o = r.get(k);
        return o instanceof Date d ? new Date(d.getTime()) : null;
    }

    private static Date maxDate(Date... ds) {
        Date m = null;
        for (Date d : ds) {
            if (d != null && (m == null || d.after(m))) {
                m = d;
            }
        }
        return m;
    }

    private static String budgetRange(BigDecimal v) {
        if (v.compareTo(new BigDecimal("1000000")) >= 0) {
            return "100万以上";
        }
        if (v.compareTo(new BigDecimal("500000")) >= 0) {
            return "50-100万";
        }
        if (v.compareTo(new BigDecimal("100000")) >= 0) {
            return "10-50万";
        }
        return "10万以下";
    }

    private static String followLabel(String t) {
        return switch (StringUtils.defaultString(t)) {
            case "PHONE" -> "电话回访";
            case "VISIT" -> "上门拜访";
            case "WECHAT" -> "微信沟通";
            case "EMAIL" -> "邮件沟通";
            case "MEETING" -> "需求沟通会";
            case "CONSULT" -> "发起咨询";
            default -> "跟进";
        };
    }
}
