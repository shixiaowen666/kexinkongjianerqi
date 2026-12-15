package org.dromara.trustspace.portal.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.constant.HttpStatus;
import org.dromara.common.core.utils.ServletUtils;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.common.domain.TsVisitLog;
import org.dromara.trustspace.common.mapper.TsVisitLogMapper;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.phase1.dto.*;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.phase1.gateway.Phase1ResourceGateway;
import org.dromara.trustspace.demand.domain.TsDemand;
import org.dromara.trustspace.demand.mapper.TsDemandMapper;
import org.dromara.trustspace.partner.domain.TsPartner;
import org.dromara.trustspace.partner.mapper.TsPartnerMapper;
import org.dromara.trustspace.portal.domain.*;
import org.dromara.trustspace.portal.domain.bo.*;
import org.dromara.trustspace.portal.domain.vo.*;
import org.dromara.trustspace.portal.mapper.*;
import org.dromara.trustspace.portal.service.ITsPortalPublicService;
import org.dromara.trustspace.portal.service.support.PortalSupport;
import org.dromara.trustspace.reslib.domain.TsPrdSpaceRel;
import org.dromara.trustspace.reslib.service.ITsSolutionService;
import org.dromara.trustspace.reslib.service.support.ReslibEnricher;
import org.dromara.trustspace.shelf.domain.TsDemandShelf;
import org.dromara.trustspace.shelf.domain.TsShelfItem;
import org.dromara.trustspace.shelf.mapper.TsDemandShelfMapper;
import org.dromara.trustspace.shelf.mapper.TsShelfItemMapper;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.domain.TsSpacePortalBanner;
import org.dromara.trustspace.space.domain.TsSpacePortalConfig;
import org.dromara.trustspace.space.domain.TsSpacePortalRecommend;
import org.dromara.trustspace.space.domain.TsSpaceTemplate;
import org.dromara.trustspace.space.mapper.TsSpacePortalBannerMapper;
import org.dromara.trustspace.space.mapper.TsSpacePortalConfigMapper;
import org.dromara.trustspace.space.mapper.TsSpacePortalRecommendMapper;
import org.dromara.trustspace.space.mapper.TsSpaceTemplateMapper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * 子空间门户公开只读服务实现
 * <p>
 * 数据口径：产品 / 资源 = ts_shelf_item(shelf_status=ON) + 一期 Gateway；伙伴 / 需求 / 上架关系复用 W1/W3/W4 实体（只读）；需求 = ts_demand_shelf(ON) ⋈ ts_demand；
 * 数商 = ts_partner(coop_status=ACTIVE)；统计 = 在架数 / 伙伴数 / 需求数 / 一期订单；手机号、信用代码、评价人、买方均脱敏。
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11  修改：2026-12-12 consultType（ORDER 意向）/ about 联系人脱敏 / 埋点改页面触发
 *       2026-12-13 R7（F-3 / Q-F3）：parseColumns 缺 news 栏目时自动补入「新闻中心」（门户 6 → 7 栏）
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsPortalPublicServiceImpl implements ITsPortalPublicService {

    private static final Set<String> CONSULT_TYPES = Set.of("PRODUCT", "DEMAND", "RESOURCE", "PARTNER");
    /** 咨询类型：CONSULT 普通咨询（默认）；ORDER 订购 / 申请使用意向（仅产品 / 资源，须登录） */
    private static final String CONSULT = "CONSULT";
    private static final String ORDER = "ORDER";
    private static final Set<String> ORDER_OBJ_TYPES = Set.of("PRODUCT", "RESOURCE");
    /** 埋点对象类型：ShelfObjTypeEnum 全部 + COLUMN（列表页 / 栏目级 PV，obj_id = 栏目序号 trade=2 / demand=3 / merchant=4） */
    private static final Set<String> VISIT_TYPES = Stream.concat(Arrays.stream(ShelfObjTypeEnum.values()).map(ShelfObjTypeEnum::getCode), Stream.of("COLUMN")).collect(Collectors.toSet());

    private final PortalSupport support;
    private final TsSpacePortalConfigMapper configMapper;
    private final TsSpaceTemplateMapper templateMapper;
    private final TsSpacePortalBannerMapper bannerMapper;
    private final TsSpacePortalRecommendMapper recommendMapper;
    private final TsPartnerMapper partnerMapper;
    private final TsDemandMapper demandMapper;
    private final TsDemandShelfMapper demandShelfMapper;
    private final TsPortalReviewMapper reviewMapper;
    private final TsPortalConsultMapper consultMapper;
    private final TsShelfItemMapper shelfItemMapper;
    private final Phase1ProductGateway productGateway;
    private final Phase1ResourceGateway resourceGateway;
    private final Phase1OrderGateway orderGateway;
    private final ReslibEnricher enricher;
    private final ITsSolutionService solutionService;
    private final TsVisitLogMapper visitLogMapper;

    // ------------------------------------------------------------------ config / home / about

    @Override
    public TsPortalSpaceVo config(String slug, boolean preview) {
        TsSpace space = support.resolve(slug, preview);
        return buildConfig(space, true);
    }

    @Override
    public TsPortalHomeVo home(String slug) {
        TsSpace space = support.resolve(slug);
        TsPortalHomeVo vo = new TsPortalHomeVo();
        vo.setConfig(buildConfig(space, true));
        List<TsShelfItem> items = onItems(space.getSpaceId(), ShelfObjTypeEnum.PRODUCT);
        List<TsPortalTradeItemVo> cards = toCards(space.getSpaceId(), items);
        cards.sort(Comparator.comparing((TsPortalTradeItemVo c) -> c.getTradeCount() == null ? 0L : c.getTradeCount()).reversed());
        vo.setHotProducts(cards.stream().limit(8).collect(Collectors.toList()));
        vo.setLatestDemands(demandCards(space.getSpaceId(), null, 1, 6).getRows());
        vo.setRecommendPartners(recommendPartners(space.getSpaceId(), 6));
        vo.setSolutions(solutionService.listPublished(space.getIndustryCode(), 4));
        vo.setAdvantages(advantages(space));
        return vo;
    }

    @Override
    public TsPortalAboutVo about(String slug) {
        TsSpace space = support.resolve(slug);
        TsPortalAboutVo vo = new TsPortalAboutVo();
        vo.setConfig(buildConfig(space, true));
        vo.setMainSourceList(PortalSupport.split(space.getMainSources()));
        IndustryEnum ind = IndustryEnum.of(space.getIndustryCode());
        vo.setIndustryTagList(PortalSupport.split(ind == null ? null : ind.getTags()));
        vo.setAdvantages(advantages(space));
        List<TsPartner> list = partnerMapper.selectList(activePartners(space.getSpaceId())
            .in(TsPartner::getPartnerLevel, List.of("STRATEGIC", "CORE")).orderByDesc(TsPartner::getRatingScore).last("limit 8"));
        vo.setStrategicPartners(toPartnerCards(space.getSpaceId(), list));
        // 联系信息脱敏规则与 MaskUtils 一致（姓名 赵* / 手机 138****1003）
        vo.setContactName(MaskUtils.name(space.getOwnerName()));
        vo.setContactPhone(MaskUtils.phone(space.getOwnerPhone()));
        return vo;
    }

    private TsPortalSpaceVo buildConfig(TsSpace space, boolean withExtras) {
        TsPortalSpaceVo vo = new TsPortalSpaceVo();
        vo.setSpaceId(space.getSpaceId());
        vo.setSpaceName(space.getSpaceName());
        vo.setSpaceCode(space.getSpaceCode());
        vo.setSlug(StringUtils.lowerCase(space.getSpaceCode()));
        vo.setIndustryCode(space.getIndustryCode());
        vo.setSpaceStatus(space.getStatus());
        vo.setPortalUrl(space.getPortalUrl());
        vo.setIntro(space.getIntro());
        vo.setPositioning(space.getPositioning());
        vo.setMainSources(space.getMainSources());
        vo.setOperatorSubject(space.getOperatorSubject());
        vo.setEffectiveTime(space.getEffectiveTime());
        vo.setThemeColor(space.getThemeColor());
        vo.setPortalTitle(space.getSpaceName());
        TsSpaceTemplate tpl = StringUtils.isBlank(space.getTemplateCode()) ? null
            : templateMapper.selectOne(Wrappers.<TsSpaceTemplate>lambdaQuery().eq(TsSpaceTemplate::getTemplateCode, space.getTemplateCode()).last("limit 1"));
        IndustryEnum ind = IndustryEnum.of(space.getIndustryCode());
        vo.setIndustryTags(tpl != null && StringUtils.isNotBlank(tpl.getIndustryTags()) ? tpl.getIndustryTags() : ind == null ? null : ind.getTags());
        String columnsJson = tpl == null ? null : tpl.getDefaultColumns();
        TsSpacePortalConfig cfg = configMapper.selectOne(Wrappers.<TsSpacePortalConfig>lambdaQuery().eq(TsSpacePortalConfig::getSpaceId, space.getSpaceId()).last("limit 1"));
        if (cfg != null) {
            vo.setConfigId(cfg.getConfigId());
            if (StringUtils.isNotBlank(cfg.getPortalTitle())) vo.setPortalTitle(cfg.getPortalTitle());
            if (StringUtils.isNotBlank(cfg.getThemeColor())) vo.setThemeColor(cfg.getThemeColor());
            if (StringUtils.isNotBlank(cfg.getIntro())) vo.setIntro(cfg.getIntro());
            vo.setLogoOssId(cfg.getLogoOssId());
            vo.setLogoUrl(support.ossUrl(cfg.getLogoOssId()));
            vo.setSlogan(cfg.getSlogan());
            vo.setPublishTime(cfg.getPublishTime());
            if (StringUtils.isNotBlank(cfg.getColumnsJson())) columnsJson = cfg.getColumnsJson();
        }
        if (StringUtils.isBlank(vo.getThemeColor()) && ind != null) vo.setThemeColor(ind.getDefaultColor());
        vo.setPublished(cfg != null && cfg.getPublishTime() != null);
        vo.setColumnsJson(columnsJson);
        vo.setColumns(parseColumns(columnsJson));
        if (!withExtras) return vo;
        // banners
        List<TsSpacePortalBanner> banners = bannerMapper.selectList(Wrappers.<TsSpacePortalBanner>lambdaQuery().eq(TsSpacePortalBanner::getSpaceId, space.getSpaceId()).orderByAsc(TsSpacePortalBanner::getSortNo));
        Map<Long, String> urls = support.ossUrlMap(banners.stream().map(TsSpacePortalBanner::getOssId).collect(Collectors.toList()));
        vo.setBanners(banners.stream().map(b -> {
            TsPortalSpaceVo.BannerVo bv = new TsPortalSpaceVo.BannerVo();
            bv.setBannerId(b.getBannerId());
            bv.setOssId(b.getOssId());
            bv.setUrl(urls.get(b.getOssId()));
            bv.setTitle(b.getTitle());
            bv.setLinkUrl(b.getLinkUrl());
            bv.setSortNo(b.getSortNo());
            return bv;
        }).collect(Collectors.toList()));
        // recommends
        vo.setRecommends(recommendPartners(space.getSpaceId(), 12).stream().map(p -> {
            TsPortalSpaceVo.RecommendVo r = new TsPortalSpaceVo.RecommendVo();
            r.setPartnerId(p.getPartnerId());
            r.setPartnerName(p.getPartnerName());
            r.setDisplayName(p.getDisplayName());
            r.setLogoOssId(p.getLogoOssId());
            r.setLogoUrl(p.getLogoUrl());
            r.setPartnerLevel(p.getPartnerLevel());
            return r;
        }).collect(Collectors.toList()));
        vo.setStats(stats(space.getSpaceId()));
        return vo;
    }

    private List<TsPortalSpaceVo.ColumnVo> parseColumns(String json) {
        List<TsPortalSpaceVo.ColumnVo> out = new ArrayList<>();
        if (StringUtils.isNotBlank(json)) {
            try {
                out = JsonUtils.parseArray(json, TsPortalSpaceVo.ColumnVo.class);
            } catch (Exception ignore) {
                out = new ArrayList<>();
            }
        }
        if (out == null || out.isEmpty()) {
            String[][] def = {{"home", "首页"}, {"trade", "交易大厅"}, {"demand", "需求大厅"}, {"merchant", "数商大厅"}, {"about", "空间介绍"}, {"join", "入驻申请"}};
            out = new ArrayList<>();
            for (int i = 0; i < def.length; i++) {
                TsPortalSpaceVo.ColumnVo c = new TsPortalSpaceVo.ColumnVo();
                c.setCode(def[i][0]);
                c.setName(def[i][1]);
                c.setSort(i + 1);
                out.add(c);
            }
        }
        // Q-F3（R7 W2）：门户栏目 6 → 7，历史配置 / 种子缺 news 时自动补入「新闻中心」（紧随 merchant 之后；P04 显式 enabled=false 仍会被下面过滤）
        if (out.stream().noneMatch(c -> "news".equals(c.getCode()))) {
            Integer merchantSort = out.stream().filter(c -> "merchant".equals(c.getCode())).map(TsPortalSpaceVo.ColumnVo::getSort).filter(Objects::nonNull).findFirst().orElse(4);
            TsPortalSpaceVo.ColumnVo news = new TsPortalSpaceVo.ColumnVo();
            news.setCode("news");
            news.setName("新闻中心");
            news.setSort(merchantSort);
            out.add(news);
        }
        // 只下发已开启栏目（enabled=false 过滤；home 恒保留），匿名门户据此渲染头部与路由守卫
        out.removeIf(c -> Boolean.FALSE.equals(c.getEnabled()) && !"home".equals(c.getCode()));
        // 稳定排序：news 与 merchant 同 sort 且后插入 → 落在 merchant 之后、about 之前
        out.sort(Comparator.comparing(c -> c.getSort() == null ? 99 : c.getSort()));
        return out;
    }

    private TsPortalSpaceVo.StatVo stats(Long spaceId) {
        TsPortalSpaceVo.StatVo s = new TsPortalSpaceVo.StatVo();
        s.setProductCount(shelfItemMapper.selectCount(onWrapper(spaceId, ShelfObjTypeEnum.PRODUCT)));
        s.setResourceCount(shelfItemMapper.selectCount(onWrapper(spaceId, ShelfObjTypeEnum.RESOURCE)));
        s.setPartnerCount(partnerMapper.selectCount(activePartners(spaceId)));
        s.setDemandCount(demandShelfMapper.selectCount(Wrappers.<TsDemandShelf>lambdaQuery().eq(TsDemandShelf::getSpaceId, spaceId).eq(TsDemandShelf::getShelfStatus, "ON")));
        try {
            P1OrderStatDTO o = orderGateway.sumStat(spaceId, LocalDate.now().minusYears(3), LocalDate.now());
            s.setOrderCount(o.getOrderCount() == null ? 0L : o.getOrderCount());
            s.setTradeAmount(o.getOrderAmount() == null ? BigDecimal.ZERO : o.getOrderAmount());
        } catch (Exception e) {
            s.setOrderCount(0L);
            s.setTradeAmount(BigDecimal.ZERO);
        }
        return s;
    }

    private List<TsPortalHomeVo.AdvantageVo> advantages(TsSpace space) {
        IndustryEnum ind = IndustryEnum.of(space.getIndustryCode());
        String name = ind == null ? "行业" : ind.getLabel();
        String[][] def = {
            {"Lock", "可信流通", "基于隐私计算与区块链存证，数据可用不可见，全流程可追溯"},
            {"Connection", name + "数据汇聚", "汇聚" + name + "领域优质资源与产品，统一目录、统一标准"},
            {"Medal", "合规保障", "主体准入审核、资质核验、分级授权，满足数据安全合规要求"},
            {"Service", "生态协同", "数商、服务商、需求方多方协同，撮合供需、共建场景"}};
        List<TsPortalHomeVo.AdvantageVo> out = new ArrayList<>();
        for (String[] d : def) {
            TsPortalHomeVo.AdvantageVo a = new TsPortalHomeVo.AdvantageVo();
            a.setIcon(d[0]);
            a.setTitle(d[1]);
            a.setDesc(d[2]);
            out.add(a);
        }
        return out;
    }

    // ------------------------------------------------------------------ trade

    @Override
    public TableDataInfo<TsPortalTradeItemVo> trade(String slug, TsPortalTradeQueryBo bo, PageQuery pq) {
        TsSpace space = support.resolve(slug);
        Long spaceId = space.getSpaceId();
        if (bo == null) bo = new TsPortalTradeQueryBo();
        List<TsShelfItem> items = new ArrayList<>();
        boolean wantProduct = StringUtils.isBlank(bo.getObjType()) || "PRODUCT".equals(bo.getObjType());
        boolean wantResource = StringUtils.isBlank(bo.getObjType()) || "RESOURCE".equals(bo.getObjType());
        if (wantProduct) items.addAll(onItems(spaceId, ShelfObjTypeEnum.PRODUCT));
        if (wantResource) items.addAll(onItems(spaceId, ShelfObjTypeEnum.RESOURCE));
        List<TsPortalTradeItemVo> cards = toCards(spaceId, items);
        // ---- 过滤
        String kw = StringUtils.trimToNull(bo.getKeyword());
        final TsPortalTradeQueryBo q = bo;
        cards = cards.stream().filter(c -> {
            if (StringUtils.isNotBlank(q.getSubType()) && !q.getSubType().equalsIgnoreCase(c.getObjSubType())) return false;
            if (StringUtils.isNotBlank(q.getPriceType())) {
                String pt = c.getPriceType() == null ? "NEGOTIABLE" : c.getPriceType();
                if (!q.getPriceType().equals(pt)) return false;
            }
            if (q.getPriceMin() != null && (c.getPrice() == null || c.getPrice().compareTo(q.getPriceMin()) < 0)) return false;
            if (q.getPriceMax() != null && (c.getPrice() == null || c.getPrice().compareTo(q.getPriceMax()) > 0)) return false;
            if (StringUtils.isNotBlank(q.getUpdateFreq()) && !q.getUpdateFreq().equals(c.getUpdateFreq())) return false;
            if (StringUtils.isNotBlank(q.getHeatTag()) && !q.getHeatTag().equals(c.getHeatTag())) return false;
            if (q.getSubjectId() != null && !q.getSubjectId().equals(c.getSubjectId())) return false;
            if (kw != null && !(StringUtils.contains(c.getObjName(), kw) || StringUtils.contains(c.getObjCode(), kw)
                || StringUtils.contains(c.getSubjectName(), kw) || StringUtils.contains(c.getSummary(), kw))) return false;
            return true;
        }).collect(Collectors.toList());
        // ---- 排序白名单
        Comparator<TsPortalTradeItemVo> cmp;
        switch (StringUtils.defaultString(bo.getOrderBy())) {
            case "new" -> cmp = Comparator.comparing((TsPortalTradeItemVo c) -> c.getShelfTime() == null ? new Date(0) : c.getShelfTime()).reversed();
            case "visit" -> cmp = Comparator.comparing((TsPortalTradeItemVo c) -> c.getVisitCount() == null ? 0L : c.getVisitCount()).reversed();
            case "priceAsc" -> cmp = Comparator.comparing((TsPortalTradeItemVo c) -> c.getPrice() == null ? new BigDecimal("1e18") : c.getPrice());
            case "priceDesc" -> cmp = Comparator.comparing((TsPortalTradeItemVo c) -> c.getPrice() == null ? BigDecimal.valueOf(-1) : c.getPrice()).reversed();
            default -> cmp = Comparator.comparing((TsPortalTradeItemVo c) -> c.getTradeCount() == null ? 0L : c.getTradeCount()).reversed()
                .thenComparing(c -> c.getVisitCount() == null ? 0L : c.getVisitCount(), Comparator.reverseOrder());
        }
        cards.sort(cmp);
        return pageOf(cards, pq, 12);
    }

    @Override
    public TsPortalProductDetailVo product(String slug, Long productId) {
        TsSpace space = support.resolve(slug);
        TsShelfItem item = requireOn(space.getSpaceId(), ShelfObjTypeEnum.PRODUCT, productId);
        P1ProductDTO dto = productGateway.getById(productId);
        if (dto == null) throw new ServiceException("产品不存在或已下架", HttpStatus.NOT_FOUND);
        TsPortalProductDetailVo vo = new TsPortalProductDetailVo();
        fillProduct(vo, item, dto);
        enrichCards(space.getSpaceId(), List.of(vo));
        vo.setSpecDesc(dto.getSpecDesc());
        vo.setDataScope(dto.getDataScope());
        vo.setApiDoc(dto.getApiDoc());
        vo.setSampleJson(dto.getSampleJson());
        vo.setScenesJson(dto.getScenesJson());
        vo.setCasesJson(dto.getCasesJson());
        if (dto.getSubjectId() != null) {
            TsPartner p = partnerMapper.selectOne(activePartners(space.getSpaceId()).eq(TsPartner::getSubjectId, dto.getSubjectId()).last("limit 1"));
            if (p != null) {
                vo.setPartnerId(p.getPartnerId());
                vo.setPartnerLevel(p.getPartnerLevel());
            }
        }
        vo.setReviews(reviewMapper.selectList(Wrappers.<TsPortalReview>lambdaQuery().eq(TsPortalReview::getProductId, productId)
                .eq(TsPortalReview::getStatus, "0").orderByDesc(TsPortalReview::getReviewTime).last("limit 20"))
            .stream().map(r -> {
                TsPortalProductDetailVo.ReviewVo rv = new TsPortalProductDetailVo.ReviewVo();
                rv.setReviewId(r.getReviewId());
                rv.setReviewerName(MaskUtils.name(r.getReviewerName()));
                rv.setScore(r.getScore());
                rv.setContent(r.getContent());
                rv.setReviewTime(r.getReviewTime());
                return rv;
            }).collect(Collectors.toList()));
        P1PageQuery oq = new P1PageQuery();
        oq.setIds(List.of(productId));
        oq.setPageSize(10);
        vo.setTradeRecords(orderGateway.page(oq).getRows().stream().filter(o -> !"CLOSED".equals(o.getOrderStatus())).map(o -> {
            TsPortalProductDetailVo.TradeRecordVo t = new TsPortalProductDetailVo.TradeRecordVo();
            t.setOrderNo(o.getOrderNo() == null ? null : o.getOrderNo().length() > 8 ? o.getOrderNo().substring(0, 4) + "****" + o.getOrderNo().substring(o.getOrderNo().length() - 4) : o.getOrderNo());
            t.setBuyerName(maskOrg(o.getBuyerName()));
            t.setAmount(o.getAmount());
            t.setOrderStatus(o.getOrderStatus());
            t.setOrderTime(o.getOrderTime());
            return t;
        }).collect(Collectors.toList()));
        List<TsShelfItem> others = onItems(space.getSpaceId(), ShelfObjTypeEnum.PRODUCT).stream()
            .filter(i -> !Objects.equals(i.getObjId(), productId)).limit(6).collect(Collectors.toList());
        vo.setRelated(toCards(space.getSpaceId(), others));
        return vo;
    }

    @Override
    public TsPortalResourceDetailVo resource(String slug, Long resourceId) {
        TsSpace space = support.resolve(slug);
        TsShelfItem item = requireOn(space.getSpaceId(), ShelfObjTypeEnum.RESOURCE, resourceId);
        P1ResourceDTO dto = resourceGateway.getById(resourceId);
        if (dto == null) throw new ServiceException("资源不存在或已下架", HttpStatus.NOT_FOUND);
        TsPortalResourceDetailVo vo = new TsPortalResourceDetailVo();
        fillResource(vo, item, dto);
        enrichCards(space.getSpaceId(), List.of(vo));
        vo.setCategoryL1(dto.getCategoryL1());
        vo.setCategoryL2(dto.getCategoryL2());
        vo.setSourceDept(dto.getSourceDept());
        vo.setBusinessDesc(dto.getBusinessDesc());
        vo.setDataScaleDesc(dto.getDataScaleDesc());
        vo.setProviderName(dto.getProviderName());
        vo.setSampleJson(dto.getSampleJson());
        vo.setFields(resourceGateway.listFields(resourceId));
        List<TsShelfItem> others = onItems(space.getSpaceId(), ShelfObjTypeEnum.RESOURCE).stream()
            .filter(i -> !Objects.equals(i.getObjId(), resourceId)).limit(6).collect(Collectors.toList());
        vo.setRelated(toCards(space.getSpaceId(), others));
        return vo;
    }

    private LambdaQueryWrapper<TsShelfItem> onWrapper(Long spaceId, ShelfObjTypeEnum type) {
        return Wrappers.<TsShelfItem>lambdaQuery().eq(TsShelfItem::getSpaceId, spaceId)
            .eq(TsShelfItem::getObjType, type.getCode()).eq(TsShelfItem::getShelfStatus, "ON");
    }

    private List<TsShelfItem> onItems(Long spaceId, ShelfObjTypeEnum type) {
        return shelfItemMapper.selectList(onWrapper(spaceId, type).orderByDesc(TsShelfItem::getShelfTime));
    }

    private TsShelfItem requireOn(Long spaceId, ShelfObjTypeEnum type, Long objId) {
        TsShelfItem item = shelfItemMapper.selectOne(onWrapper(spaceId, type).eq(TsShelfItem::getObjId, objId).last("limit 1"));
        if (item == null) throw new ServiceException("该对象未在本空间上架", HttpStatus.NOT_FOUND);
        return item;
    }

    private List<TsPortalTradeItemVo> toCards(Long spaceId, List<TsShelfItem> items) {
        if (items.isEmpty()) return new ArrayList<>();
        List<Long> pids = items.stream().filter(i -> "PRODUCT".equals(i.getObjType())).map(TsShelfItem::getObjId).collect(Collectors.toList());
        List<Long> rids = items.stream().filter(i -> "RESOURCE".equals(i.getObjType())).map(TsShelfItem::getObjId).collect(Collectors.toList());
        Map<Long, P1ProductDTO> pm = pids.isEmpty() ? Collections.emptyMap() : productGateway.mapByIds(pids);
        Map<Long, P1ResourceDTO> rm = rids.isEmpty() ? Collections.emptyMap() : resourceGateway.mapByIds(rids);
        List<TsPortalTradeItemVo> out = new ArrayList<>();
        for (TsShelfItem i : items) {
            TsPortalTradeItemVo v = new TsPortalTradeItemVo();
            if ("PRODUCT".equals(i.getObjType())) {
                P1ProductDTO d = pm.get(i.getObjId());
                if (d == null || !"ON".equals(d.getShelfStatus())) continue;
                fillProduct(v, i, d);
            } else {
                P1ResourceDTO d = rm.get(i.getObjId());
                if (d == null || !"ON".equals(d.getShelfStatus())) continue;
                fillResource(v, i, d);
            }
            out.add(v);
        }
        enrichCards(spaceId, out);
        return out;
    }

    private void fillProduct(TsPortalTradeItemVo v, TsShelfItem i, P1ProductDTO d) {
        v.setItemId(i.getItemId());
        v.setObjType("PRODUCT");
        v.setObjId(d.getProductId());
        v.setObjCode(d.getProductCode());
        v.setObjName(d.getProductName());
        v.setObjSubType(d.getProductType());
        v.setIndustryCode(d.getIndustryCode());
        v.setSubjectId(d.getSubjectId());
        v.setSubjectName(d.getSubjectName());
        v.setDeliveryMode(d.getDeliveryMode());
        v.setPriceType(d.getPriceType());
        v.setPrice(d.getPrice());
        v.setPriceUnit(d.getPriceUnit());
        v.setSummary(d.getProductDesc());
        v.setVersion(d.getVersion());
        v.setTradeCount(d.getTradeCount());
        v.setTradeAmount(d.getTradeAmount());
        v.setShelfDesc(i.getShelfDesc());
        v.setShelfTime(i.getShelfTime());
        v.setUpdateTime(d.getUpdateTime());
    }

    private void fillResource(TsPortalTradeItemVo v, TsShelfItem i, P1ResourceDTO d) {
        v.setItemId(i.getItemId());
        v.setObjType("RESOURCE");
        v.setObjId(d.getResourceId());
        v.setObjCode(d.getResourceCode());
        v.setObjName(d.getResourceName());
        v.setObjSubType(d.getResourceType());
        v.setIndustryCode(d.getIndustryCode());
        v.setSubjectId(d.getSubjectId());
        v.setSubjectName(d.getSubjectName());
        v.setUpdateFreq(d.getUpdateFreq());
        v.setDataScale(d.getDataScale());
        v.setSecurityLevel(d.getSecurityLevel());
        v.setPriceType("NEGOTIABLE");
        v.setSummary(d.getBusinessDesc());
        v.setTradeCount(0L);
        v.setShelfDesc(i.getShelfDesc());
        v.setShelfTime(i.getShelfTime());
        v.setUpdateTime(d.getUpdateTime());
    }

    /** 访问量 / 热度标签 / 评价均分 */
    private void enrichCards(Long spaceId, List<? extends TsPortalTradeItemVo> cards) {
        List<Long> pids = cards.stream().filter(c -> "PRODUCT".equals(c.getObjType())).map(TsPortalTradeItemVo::getObjId).collect(Collectors.toList());
        List<Long> rids = cards.stream().filter(c -> "RESOURCE".equals(c.getObjType())).map(TsPortalTradeItemVo::getObjId).collect(Collectors.toList());
        Map<Long, Long> pv = enricher.visitCountMap(ShelfObjTypeEnum.PRODUCT, pids);
        Map<Long, Long> rv = enricher.visitCountMap(ShelfObjTypeEnum.RESOURCE, rids);
        Map<Long, TsPrdSpaceRel> rels = enricher.productRelMap(spaceId, pids);
        Map<Long, BigDecimal[]> reviews = new HashMap<>();
        if (!pids.isEmpty()) {
            for (Map<String, Object> r : reviewMapper.selectMaps(Wrappers.<TsPortalReview>query().select("product_id", "count(1) as cnt", "avg(score) as avg_score")
                .in("product_id", pids).eq("status", "0").groupBy("product_id"))) {
                reviews.put(((Number) r.get("product_id")).longValue(), new BigDecimal[]{new BigDecimal(String.valueOf(r.get("cnt"))), new BigDecimal(String.valueOf(r.get("avg_score")))});
            }
        }
        for (TsPortalTradeItemVo c : cards) {
            if ("PRODUCT".equals(c.getObjType())) {
                c.setVisitCount(pv.getOrDefault(c.getObjId(), 0L));
                TsPrdSpaceRel rel = rels.get(c.getObjId());
                c.setHeatTag(rel == null ? null : rel.getHeatTag());
                BigDecimal[] rs = reviews.get(c.getObjId());
                c.setReviewCount(rs == null ? 0L : rs[0].longValue());
                c.setReviewScore(rs == null ? null : rs[1].setScale(1, RoundingMode.HALF_UP));
            } else {
                c.setVisitCount(rv.getOrDefault(c.getObjId(), 0L));
                c.setReviewCount(0L);
            }
        }
    }

    // ------------------------------------------------------------------ demand

    @Override
    public TableDataInfo<TsPortalDemandVo> demands(String slug, TsPortalDemandQueryBo bo, PageQuery pq) {
        TsSpace space = support.resolve(slug);
        int size = pq.getPageSize() == null ? 10 : Math.min(pq.getPageSize(), TsConstants.MAX_PAGE_SIZE);
        return demandCards(space.getSpaceId(), bo, pq.getPageNum() == null ? 1 : pq.getPageNum(), size);
    }

    @Override
    public TsPortalDemandVo demand(String slug, Long demandId) {
        TsSpace space = support.resolve(slug);
        TsDemandShelf s = demandShelfMapper.selectOne(Wrappers.<TsDemandShelf>lambdaQuery()
            .eq(TsDemandShelf::getSpaceId, space.getSpaceId()).eq(TsDemandShelf::getDemandId, demandId)
            .eq(TsDemandShelf::getShelfStatus, "ON").last("limit 1"));
        TsDemand d = s == null ? null : demandMapper.selectById(demandId);
        if (d == null) throw new ServiceException("需求不存在或未发布", HttpStatus.NOT_FOUND);
        TsPortalDemandVo vo = toDemandVo(s, d);
        vo.setVisitCount(enricher.visitCountMap(ShelfObjTypeEnum.DEMAND, List.of(demandId)).getOrDefault(demandId, 0L));
        vo.setConsultCount(consultMapper.selectCount(Wrappers.<TsPortalConsult>lambdaQuery().eq(TsPortalConsult::getObjType, "DEMAND").eq(TsPortalConsult::getObjId, demandId)));
        return vo;
    }

    private TableDataInfo<TsPortalDemandVo> demandCards(Long spaceId, TsPortalDemandQueryBo bo, int pageNum, int pageSize) {
        List<TsDemandShelf> shelves = demandShelfMapper.selectList(Wrappers.<TsDemandShelf>lambdaQuery()
            .eq(TsDemandShelf::getSpaceId, spaceId).eq(TsDemandShelf::getShelfStatus, "ON")
            .orderByAsc(TsDemandShelf::getSortNo).orderByDesc(TsDemandShelf::getPublishTime));
        if (shelves.isEmpty()) return new TableDataInfo<>(new ArrayList<>(), 0);
        Map<Long, TsDemand> dm = demandMapper.selectList(Wrappers.<TsDemand>lambdaQuery()
                .in(TsDemand::getDemandId, shelves.stream().map(TsDemandShelf::getDemandId).collect(Collectors.toList())))
            .stream().collect(Collectors.toMap(TsDemand::getDemandId, Function.identity(), (a, b) -> a));
        String kw = bo == null ? null : StringUtils.trimToNull(bo.getKeyword());
        List<TsPortalDemandVo> all = new ArrayList<>();
        for (TsDemandShelf s : shelves) {
            TsDemand d = dm.get(s.getDemandId());
            if (d == null) continue;
            if (bo != null) {
                if (StringUtils.isNotBlank(bo.getDemandType()) && !bo.getDemandType().equals(d.getDemandType())) continue;
                if (StringUtils.isNotBlank(bo.getUrgency()) && !bo.getUrgency().equals(d.getUrgency())) continue;
                if (kw != null && !(StringUtils.contains(d.getDemandName(), kw) || StringUtils.contains(d.getProposerName(), kw) || StringUtils.contains(d.getTags(), kw))) continue;
            }
            all.add(toDemandVo(s, d));
        }
        TableDataInfo<TsPortalDemandVo> page = pageOf(all, pageNum, pageSize);
        Map<Long, Long> visits = enricher.visitCountMap(ShelfObjTypeEnum.DEMAND, page.getRows().stream().map(TsPortalDemandVo::getDemandId).collect(Collectors.toList()));
        page.getRows().forEach(v -> v.setVisitCount(visits.getOrDefault(v.getDemandId(), 0L)));
        return page;
    }

    private TsPortalDemandVo toDemandVo(TsDemandShelf s, TsDemand d) {
        TsPortalDemandVo v = new TsPortalDemandVo();
        v.setShelfId(s.getShelfId());
        v.setDemandId(d.getDemandId());
        v.setDemandNo(d.getDemandNo());
        v.setDemandName(d.getDemandName());
        v.setProposerType(d.getProposerType());
        v.setProposerName(maskOrg(d.getProposerName()));
        v.setIndustryCode(d.getIndustryCode());
        v.setDemandType(d.getDemandType());
        v.setUrgency(d.getUrgency());
        v.setBudgetMin(d.getBudgetMin());
        v.setBudgetMax(d.getBudgetMax());
        v.setDescription(d.getDescription());
        v.setExpectedDate(d.getExpectedDate());
        v.setDemandStatus(d.getDemandStatus());
        v.setTags(d.getTags());
        v.setContactName(MaskUtils.name(d.getContactName()));
        v.setContactPhone(MaskUtils.phone(d.getContactPhone()));
        v.setFollowCount(d.getFollowCount());
        v.setShelfDesc(s.getShelfDesc());
        v.setValidUntil(s.getValidUntil());
        v.setPublishTime(s.getPublishTime() != null ? s.getPublishTime() : d.getPublishTime());
        return v;
    }

    // ------------------------------------------------------------------ merchant

    @Override
    public TableDataInfo<TsPortalPartnerVo> merchants(String slug, TsPortalPartnerQueryBo bo, PageQuery pq) {
        TsSpace space = support.resolve(slug);
        LambdaQueryWrapper<TsPartner> lqw = activePartners(space.getSpaceId());
        if (bo != null) {
            lqw.eq(StringUtils.isNotBlank(bo.getPartnerLevel()), TsPartner::getPartnerLevel, bo.getPartnerLevel());
            lqw.eq(StringUtils.isNotBlank(bo.getSubjectType()), TsPartner::getSubjectType, bo.getSubjectType());
            if (StringUtils.isNotBlank(bo.getRole()) && bo.getRole().matches("^[A-Z_]{1,20}$")) {
                lqw.like(TsPartner::getRoles, bo.getRole());
            }
            String kw = StringUtils.substring(StringUtils.trimToNull(bo.getKeyword()), 0, 50);
            if (kw != null) {
                lqw.and(w -> w.like(TsPartner::getPartnerName, kw).or().like(TsPartner::getDisplayName, kw).or().like(TsPartner::getCapabilityTags, kw));
            }
        }
        // 等级优先（战略 > 核心 > 普通），再按评分
        lqw.last("order by case partner_level when 'STRATEGIC' then 0 when 'CORE' then 1 else 2 end, rating_score desc nulls last, partner_id");
        int size = pq.getPageSize() == null ? 12 : Math.min(pq.getPageSize(), TsConstants.MAX_PAGE_SIZE);
        Page<TsPartner> page = partnerMapper.selectPage(new Page<>(pq.getPageNum() == null ? 1 : pq.getPageNum(), size), lqw);
        return new TableDataInfo<>(toPartnerCards(space.getSpaceId(), page.getRecords()), page.getTotal());
    }

    @Override
    public TsPortalPartnerVo merchant(String slug, Long partnerId) {
        TsSpace space = support.resolve(slug);
        TsPartner p = partnerMapper.selectOne(activePartners(space.getSpaceId()).eq(TsPartner::getPartnerId, partnerId).last("limit 1"));
        if (p == null) throw new ServiceException("数商不存在或未在本空间合作", HttpStatus.NOT_FOUND);
        TsPortalPartnerVo vo = toPartnerCards(space.getSpaceId(), List.of(p)).get(0);
        vo.setBusinessScope(p.getBusinessScope());
        vo.setRegisterCapital(p.getRegisterCapital());
        vo.setEstablishDate(p.getEstablishDate());
        if (p.getSubjectId() != null) {
            List<TsShelfItem> items = onItems(space.getSpaceId(), ShelfObjTypeEnum.PRODUCT).stream()
                .filter(i -> Objects.equals(i.getSubjectId(), p.getSubjectId())).collect(Collectors.toList());
            vo.setProducts(toCards(space.getSpaceId(), items));
        } else {
            vo.setProducts(new ArrayList<>());
        }
        return vo;
    }

    private LambdaQueryWrapper<TsPartner> activePartners(Long spaceId) {
        return Wrappers.<TsPartner>lambdaQuery().eq(TsPartner::getSpaceId, spaceId).eq(TsPartner::getCoopStatus, "ACTIVE");
    }

    private List<TsPortalPartnerVo> recommendPartners(Long spaceId, int limit) {
        List<TsSpacePortalRecommend> recs = recommendMapper.selectList(Wrappers.<TsSpacePortalRecommend>lambdaQuery().eq(TsSpacePortalRecommend::getSpaceId, spaceId).orderByAsc(TsSpacePortalRecommend::getSortNo));
        if (recs.isEmpty()) return new ArrayList<>();
        Map<Long, TsPartner> pm = partnerMapper.selectList(activePartners(spaceId).in(TsPartner::getPartnerId, recs.stream().map(TsSpacePortalRecommend::getPartnerId).collect(Collectors.toList())))
            .stream().collect(Collectors.toMap(TsPartner::getPartnerId, Function.identity(), (a, b) -> a));
        List<TsPartner> ordered = recs.stream().map(r -> pm.get(r.getPartnerId())).filter(Objects::nonNull).limit(limit).collect(Collectors.toList());
        List<TsPortalPartnerVo> out = toPartnerCards(spaceId, ordered);
        out.forEach(v -> v.setRecommended(true));
        return out;
    }

    private List<TsPortalPartnerVo> toPartnerCards(Long spaceId, List<TsPartner> list) {
        if (list.isEmpty()) return new ArrayList<>();
        Map<Long, String> logos = support.ossUrlMap(list.stream().map(TsPartner::getLogoOssId).collect(Collectors.toList()));
        Map<Long, Long> visits = enricher.visitCountMap(ShelfObjTypeEnum.PARTNER, list.stream().map(TsPartner::getPartnerId).collect(Collectors.toList()));
        Set<Long> recIds = recommendMapper.selectList(Wrappers.<TsSpacePortalRecommend>lambdaQuery().eq(TsSpacePortalRecommend::getSpaceId, spaceId))
            .stream().map(TsSpacePortalRecommend::getPartnerId).collect(Collectors.toSet());
        Map<Long, Long> prodBySubject = new HashMap<>();
        for (TsShelfItem i : onItems(spaceId, ShelfObjTypeEnum.PRODUCT)) {
            if (i.getSubjectId() != null) prodBySubject.merge(i.getSubjectId(), 1L, Long::sum);
        }
        return list.stream().map(p -> {
            TsPortalPartnerVo v = new TsPortalPartnerVo();
            v.setPartnerId(p.getPartnerId());
            v.setPartnerNo(p.getPartnerNo());
            v.setSubjectId(p.getSubjectId());
            v.setPartnerName(p.getPartnerName());
            v.setDisplayName(StringUtils.isBlank(p.getDisplayName()) ? p.getPartnerName() : p.getDisplayName());
            v.setLogoOssId(p.getLogoOssId());
            v.setLogoUrl(logos.get(p.getLogoOssId()));
            v.setSubjectType(p.getSubjectType());
            v.setRoles(PortalSupport.split(p.getRoles()));
            v.setCapabilityTags(PortalSupport.split(p.getCapabilityTags()));
            v.setPartnerLevel(p.getPartnerLevel());
            v.setCoopStatus(p.getCoopStatus());
            v.setCoopStartDate(p.getCoopStartDate());
            v.setRegionCity(p.getRegionCity());
            v.setIntro(p.getIntro());
            v.setCapabilityDesc(p.getCapabilityDesc());
            v.setContactName(MaskUtils.name(p.getContactName()));
            v.setContactPhone(MaskUtils.phone(p.getContactPhone()));
            v.setCreditCode(MaskUtils.creditCode(p.getCreditCode()));
            v.setRatingScore(p.getRatingScore());
            v.setProductCount(p.getSubjectId() == null ? 0L : prodBySubject.getOrDefault(p.getSubjectId(), 0L));
            v.setVisitCount(visits.getOrDefault(p.getPartnerId(), 0L));
            v.setRecommended(recIds.contains(p.getPartnerId()));
            return v;
        }).collect(Collectors.toList());
    }

    // ------------------------------------------------------------------ consult / visit

    @Override
    public Long consult(String slug, TsPortalConsultBo bo) {
        TsSpace space = support.resolve(slug);
        if (!CONSULT_TYPES.contains(bo.getObjType())) throw new ServiceException("咨询对象类型非法");
        String consultType = StringUtils.defaultIfBlank(bo.getConsultType(), CONSULT);
        if (!CONSULT.equals(consultType) && !ORDER.equals(consultType)) throw new ServiceException("咨询类型非法");
        boolean login = LoginHelper.isLogin();
        if (ORDER.equals(consultType)) {
            // 二期不做下单流程：「立即订购 / 申请使用」以 ORDER 意向落库由运营跟进，须登录且仅限产品 / 资源
            if (!login) throw new ServiceException("订购 / 申请使用需要先登录", HttpStatus.UNAUTHORIZED);
            if (!ORDER_OBJ_TYPES.contains(bo.getObjType())) throw new ServiceException("仅数据产品 / 数据资源支持订购申请");
        }
        if (!login) {
            if (StringUtils.isBlank(bo.getConsultName()) || StringUtils.isBlank(bo.getConsultPhone())) {
                throw new ServiceException("未登录时请填写姓名与手机号");
            }
            if (!bo.getConsultPhone().matches("^1[3-9]\\d{9}$")) throw new ServiceException("手机号格式不正确");
        }
        support.checkRate("consult", 5, 60);
        String objName;
        switch (bo.getObjType()) {
            case "PRODUCT" -> objName = requireOn(space.getSpaceId(), ShelfObjTypeEnum.PRODUCT, bo.getObjId()).getObjName();
            case "RESOURCE" -> objName = requireOn(space.getSpaceId(), ShelfObjTypeEnum.RESOURCE, bo.getObjId()).getObjName();
            case "DEMAND" -> objName = demand(slug, bo.getObjId()).getDemandName();
            default -> {
                TsPartner p = partnerMapper.selectOne(activePartners(space.getSpaceId()).eq(TsPartner::getPartnerId, bo.getObjId()).last("limit 1"));
                if (p == null) throw new ServiceException("数商不存在或未在本空间合作", HttpStatus.NOT_FOUND);
                objName = p.getPartnerName();
            }
        }
        TsPortalConsult c = new TsPortalConsult();
        c.setSpaceId(space.getSpaceId());
        c.setObjType(bo.getObjType());
        c.setObjId(bo.getObjId());
        c.setObjName(StringUtils.substring(objName, 0, 200));
        if (login) {
            c.setConsultUserId(LoginHelper.getUserId());
            c.setConsultName(StringUtils.defaultIfBlank(bo.getConsultName(), LoginHelper.getLoginUser().getNickname()));
        } else {
            c.setConsultName(bo.getConsultName());
        }
        c.setConsultPhone(bo.getConsultPhone());
        c.setContent(bo.getContent().trim());
        c.setConsultType(consultType);
        c.setStatus("PENDING");
        c.setCreateTime(new Date());
        consultMapper.insert(c);
        return c.getConsultId();
    }

    /**
     * 访问埋点：由门户页面进入时调用一次（详情页 PRODUCT / RESOURCE / DEMAND / PARTNER），已登录带 userId；
     * 详情 GET 接口不再服务端埋点，避免接口拉取（冒烟 / 预取）与页面访问双计。
     * <p>
     * 注：公共件 SensitiveLogService.visit 为 @Async，异步线程内 LoginHelper / ServletUtils 无请求上下文，user_id / visit_ip 恒为空
     * （已报架构师）；W6 visit_count 需要 userId，故门户埋点在请求线程内同步写 ts_visit_log（单行插入，已按 IP 限流 60 次/分）。
     */
    @Override
    public void visit(String slug, TsPortalVisitBo bo) {
        TsSpace space = support.resolve(slug);
        if (!VISIT_TYPES.contains(bo.getObjType())) throw new ServiceException("对象类型非法");
        support.checkRate("visit", 60, 60);
        TsVisitLog log = new TsVisitLog();
        log.setObjType(bo.getObjType());
        log.setObjId(bo.getObjId());
        log.setSpaceId(space.getSpaceId());
        log.setUserId(LoginHelper.isLogin() ? LoginHelper.getUserId() : null);
        String ip;
        try {
            ip = ServletUtils.getClientIP();
        } catch (Exception e) {
            ip = null;
        }
        log.setVisitIp(ip);
        log.setVisitTime(new Date());
        visitLogMapper.insert(log);
    }

    // ------------------------------------------------------------------ util

    private <T> TableDataInfo<T> pageOf(List<T> all, PageQuery pq, int defaultSize) {
        return pageOf(all, pq.getPageNum(), pq.getPageSize() == null ? defaultSize : pq.getPageSize());
    }

    private <T> TableDataInfo<T> pageOf(List<T> all, Integer pageNum, Integer pageSize) {
        int size = pageSize == null || pageSize <= 0 ? 10 : Math.min(pageSize, TsConstants.MAX_PAGE_SIZE);
        int num = pageNum == null || pageNum <= 0 ? 1 : pageNum;
        int from = Math.min((num - 1) * size, all.size());
        int to = Math.min(from + size, all.size());
        return new TableDataInfo<>(new ArrayList<>(all.subList(from, to)), all.size());
    }

    /** 机构名脱敏：保留前 2 字 + ** + 末 2 字 */
    private static String maskOrg(String name) {
        if (StringUtils.isBlank(name) || name.length() <= 4) return MaskUtils.name(name);
        return name.substring(0, 2) + "****" + name.substring(name.length() - 2);
    }
}
