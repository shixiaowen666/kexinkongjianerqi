package org.dromara.trustspace.demand.service.support;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.demand.domain.TsDemand;
import org.dromara.trustspace.demand.domain.vo.TsMatchResultVo;
import org.dromara.trustspace.common.enums.DemandTypeEnum;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ProductDTO;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.reslib.domain.vo.TsSolutionVo;
import org.dromara.trustspace.reslib.service.ITsSolutionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 需求匹配规则引擎（只读）
 * <p>
 * 评分：行业一致 +40、标签命中每个 +15、类型匹配 +20、预算区间 +10、近 90 天成交 +15；
 * 候选：一期在架产品（经 Phase1ProductGateway）、已发布场景方案（ITsSolutionService）、合作中生态伙伴（ts_partner 只读，W3 表）；
 * 每类取 Top10，命中理由随结果返回。
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class DemandMatchSupport {

    public static final int SCORE_INDUSTRY = 40;
    public static final int SCORE_TAG = 15;
    public static final int SCORE_TYPE = 20;
    public static final int SCORE_BUDGET = 10;
    public static final int SCORE_RECENT = 15;
    public static final int TOP_N = 10;
    private static final int RECENT_DAYS = 90;

    private final Phase1ProductGateway productGateway;
    private final Phase1OrderGateway orderGateway;
    private final ITsSolutionService solutionService;
    private final JdbcTemplate jdbcTemplate;

    public List<TsMatchResultVo> match(TsDemand d) {
        List<String> tags = splitTags(d.getTags());
        List<TsMatchResultVo> out = new ArrayList<>();
        out.addAll(matchProducts(d, tags));
        out.addAll(matchSolutions(d, tags));
        out.addAll(matchPartners(d, tags));
        return out;
    }

    // ------------------------------------------------------------------ 产品（一期）

    private List<TsMatchResultVo> matchProducts(TsDemand d, List<String> tags) {
        Map<Long, P1ProductDTO> cands = new LinkedHashMap<>();
        P1PageQuery q1 = new P1PageQuery();
        q1.setIndustryCode(d.getIndustryCode());
        q1.setPageSize(100);
        productGateway.page(q1).getRows().forEach(p -> cands.put(p.getProductId(), p));
        P1PageQuery q2 = new P1PageQuery();
        q2.setPageSize(60);
        productGateway.page(q2).getRows().forEach(p -> cands.putIfAbsent(p.getProductId(), p));
        if (cands.isEmpty()) {
            return List.of();
        }
        Set<Long> recent = recentDealProductIds(cands.keySet());
        List<TsMatchResultVo> list = new ArrayList<>();
        for (P1ProductDTO p : cands.values()) {
            TsMatchResultVo r = base("PRODUCT", p.getProductId(), p.getProductName(), p.getSubjectName(), "PHASE1");
            int score = 0;
            if (eq(p.getIndustryCode(), d.getIndustryCode())) {
                score += SCORE_INDUSTRY;
                r.getReasons().add("行业一致");
            }
            score += tagHits(r, tags, p.getProductName(), p.getProductDesc(), p.getSpecDesc(), p.getDataScope());
            if (typeMatchProduct(d.getDemandType(), p.getDeliveryMode())) {
                score += SCORE_TYPE;
                r.getReasons().add("类型匹配:" + DemandTypeEnum.labelOf(d.getDemandType()));
            }
            if (inBudget(p.getPrice(), d.getBudgetMin(), d.getBudgetMax())) {
                score += SCORE_BUDGET;
                r.getReasons().add("预算区间内");
            }
            if (recent.contains(p.getProductId())) {
                score += SCORE_RECENT;
                r.getReasons().add("近 90 天有成交");
            }
            r.setScore(score);
            list.add(r);
        }
        return top(list);
    }

    private Set<Long> recentDealProductIds(Collection<Long> productIds) {
        P1PageQuery q = new P1PageQuery();
        q.setIds(new ArrayList<>(productIds));
        q.setOrderFrom(new Date(System.currentTimeMillis() - RECENT_DAYS * 86400000L));
        q.setPageSize(500);
        return orderGateway.page(q).getRows().stream().map(P1OrderDTO::getProductId).collect(Collectors.toSet());
    }

    private boolean typeMatchProduct(String demandType, String deliveryMode) {
        if (demandType == null || deliveryMode == null) {
            return false;
        }
        return switch (demandType) {
            case "PURCHASE" -> Set.of("DATASET", "API").contains(deliveryMode);
            case "PROCESS" -> Set.of("SERVICE", "DATASET").contains(deliveryMode);
            case "CONSULT" -> Set.of("REPORT", "SERVICE").contains(deliveryMode);
            case "INTEGRATE" -> Set.of("API", "SERVICE").contains(deliveryMode);
            default -> false;
        };
    }

    // ------------------------------------------------------------------ 方案（二期）

    private List<TsMatchResultVo> matchSolutions(TsDemand d, List<String> tags) {
        List<TsSolutionVo> sols = solutionService.listPublished(null, 100);
        List<TsMatchResultVo> list = new ArrayList<>();
        for (TsSolutionVo s : sols) {
            TsMatchResultVo r = base("SOLUTION", s.getSolutionId(), s.getSolutionName(), s.getIndustryName(), "SPACE");
            int score = 0;
            if (eq(s.getIndustryCode(), d.getIndustryCode())) {
                score += SCORE_INDUSTRY;
                r.getReasons().add("行业一致");
            }
            score += tagHits(r, tags, s.getSolutionName(), s.getSceneSummary(), s.getApproach(), s.getCaseDesc());
            if ("CONSULT".equals(d.getDemandType()) || "INTEGRATE".equals(d.getDemandType())) {
                score += SCORE_TYPE;
                r.getReasons().add("类型匹配:" + DemandTypeEnum.labelOf(d.getDemandType()));
            }
            if (s.getRefCount() != null && s.getRefCount() > 0) {
                r.getReasons().add("已被引用 " + s.getRefCount() + " 次");
            }
            r.setScore(score);
            list.add(r);
        }
        return top(list);
    }

    // ------------------------------------------------------------------ 伙伴（W3 表只读）

    private List<TsMatchResultVo> matchPartners(TsDemand d, List<String> tags) {
        Timestamp since = new Timestamp(System.currentTimeMillis() - RECENT_DAYS * 86400000L);
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
            "select partner_id, partner_name, industry_codes, capability_tags, capability_desc, roles, last_coop_time, rating_score "
                + "from ts_partner where del_flag = '0' and coop_status = 'ACTIVE'");
        List<TsMatchResultVo> list = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            String roles = str(row.get("roles"));
            String industries = str(row.get("industry_codes"));
            TsMatchResultVo r = base("PARTNER", ((Number) row.get("partner_id")).longValue(), str(row.get("partner_name")),
                roleLabel(roles) + " · " + industryLabel(industries), "PARTNER");
            int score = 0;
            if (containsCode(industries, d.getIndustryCode())) {
                score += SCORE_INDUSTRY;
                r.getReasons().add("行业一致");
            }
            score += tagHits(r, tags, str(row.get("capability_tags")), str(row.get("capability_desc")));
            if (typeMatchPartner(d.getDemandType(), roles)) {
                score += SCORE_TYPE;
                r.getReasons().add("类型匹配:" + DemandTypeEnum.labelOf(d.getDemandType()));
            }
            Object last = row.get("last_coop_time");
            if (last instanceof Timestamp ts && ts.after(since)) {
                score += SCORE_RECENT;
                r.getReasons().add("近 90 天有合作");
            }
            r.setScore(score);
            list.add(r);
        }
        return top(list);
    }

    private boolean typeMatchPartner(String demandType, String roles) {
        if (demandType == null || roles == null) {
            return false;
        }
        boolean seller = roles.contains("SELLER");
        boolean provider = roles.contains("SERVICE_PROVIDER");
        return switch (demandType) {
            case "PURCHASE" -> seller;
            case "PROCESS", "CONSULT", "INTEGRATE" -> provider;
            default -> false;
        };
    }

    // ------------------------------------------------------------------ util

    private static TsMatchResultVo base(String type, Long id, String name, String sub, String source) {
        TsMatchResultVo r = new TsMatchResultVo();
        r.setObjType(type);
        r.setObjId(id);
        r.setObjName(name);
        r.setSubTitle(sub);
        r.setSource(source);
        return r;
    }

    private static int tagHits(TsMatchResultVo r, List<String> tags, String... texts) {
        if (tags.isEmpty()) {
            return 0;
        }
        String hay = Arrays.stream(texts).filter(Objects::nonNull).collect(Collectors.joining(" "));
        int hits = 0;
        for (String t : tags) {
            if (hay.contains(t)) {
                hits++;
                r.getReasons().add("标签命中:" + t);
            }
        }
        return hits * SCORE_TAG;
    }

    private static List<TsMatchResultVo> top(List<TsMatchResultVo> list) {
        return list.stream().filter(r -> r.getScore() != null && r.getScore() > 0)
            .sorted(Comparator.comparing(TsMatchResultVo::getScore, Comparator.reverseOrder()).thenComparing(TsMatchResultVo::getObjName, Comparator.nullsLast(String::compareTo)))
            .limit(TOP_N).collect(Collectors.toList());
    }

    public static List<String> splitTags(String tags) {
        if (StringUtils.isBlank(tags)) {
            return List.of();
        }
        return Arrays.stream(tags.split("[,，;；\\s]+")).map(String::trim).filter(s -> !s.isEmpty()).distinct().limit(10).collect(Collectors.toList());
    }

    private static boolean inBudget(BigDecimal price, BigDecimal min, BigDecimal max) {
        if (price == null || (min == null && max == null)) {
            return false;
        }
        boolean ge = min == null || price.compareTo(min) >= 0;
        boolean le = max == null || price.compareTo(max) <= 0;
        return ge && le;
    }

    private static boolean eq(String a, String b) {
        return a != null && a.equalsIgnoreCase(b);
    }

    private static boolean containsCode(String codes, String code) {
        return codes != null && code != null && Arrays.asList(codes.split(",")).contains(code);
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private static String roleLabel(String roles) {
        if (StringUtils.isBlank(roles)) {
            return "伙伴";
        }
        List<String> l = new ArrayList<>();
        if (roles.contains("SELLER")) {
            l.add("卖方");
        }
        if (roles.contains("SERVICE_PROVIDER")) {
            l.add("服务商");
        }
        return l.isEmpty() ? roles : String.join("/", l);
    }

    private static String industryLabel(String codes) {
        if (StringUtils.isBlank(codes)) {
            return "";
        }
        return Arrays.stream(codes.split(",")).map(IndustryEnum::labelOf).collect(Collectors.joining("/"));
    }
}
