package org.dromara.trustspace.reslib.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ProductDTO;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.reslib.domain.TsPrdSpaceRel;
import org.dromara.trustspace.reslib.domain.bo.TsProductQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsProductCardVo;
import org.dromara.trustspace.reslib.domain.vo.TsProductDetailVo;
import org.dromara.trustspace.reslib.mapper.TsPrdSpaceRelMapper;
import org.dromara.trustspace.reslib.service.ITsProductCatalogService;
import org.dromara.trustspace.reslib.service.support.ReslibEnricher;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 数据产品目录实现：目录 = 当前空间 ts_shelf_item(PRODUCT, ON) 的对象，一期字段经 Gateway 读取，二期叠加访问量 / 热度标签
 * <p>
 * 版本：v2.1.0  创建：AI研发  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-7：列表 / 详情 / 热度标签强制限定当前空间在架 ON；移除预置上架与 preset 字段
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsProductCatalogServiceImpl implements ITsProductCatalogService {

    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "tradeCount", "trade_count", "tradeAmount", "trade_amount", "price", "price", "updateTime", "update_time");
    private static final Set<String> HEAT_TAGS = Set.of("HOT", "ACTIVE", "NEW");

    private final Phase1ProductGateway productGateway;
    private final ReslibEnricher enricher;
    private final TsPrdSpaceRelMapper prdSpaceRelMapper;
    private final SensitiveLogService sensitiveLogService;

    @Override
    public TableDataInfo<TsProductCardVo> page(TsProductQueryBo bo, PageQuery pageQuery) {
        Long spaceId = SpaceContext.require();
        // F-7：目录只展示当前空间在架 ON 的产品
        Set<Long> onIds = enricher.onShelfIds(spaceId, ShelfObjTypeEnum.PRODUCT);
        if (onIds.isEmpty()) {
            return TableDataInfo.build(Collections.emptyList());
        }
        P1PageQuery q = new P1PageQuery();
        q.setIds(new ArrayList<>(onIds));
        q.setPageNum(pageQuery.getPageNum() == null ? 1 : pageQuery.getPageNum());
        q.setPageSize(Math.min(pageQuery.getPageSize() == null ? 12 : pageQuery.getPageSize(), TsConstants.MAX_PAGE_SIZE));
        if (bo != null) {
            q.setKeyword(StringUtils.substring(StringUtils.trimToNull(bo.getKeyword()), 0, 50));
            q.setIndustryCode(bo.getIndustryCode());
            q.setDeliveryModes(bo.getDeliveryModes());
            q.setSubjectId(bo.getSubjectId());
            q.setPriceMin(bo.getPriceMin());
            q.setPriceMax(bo.getPriceMax());
            q.setUpdateFrom(bo.getUpdateFrom());
            q.setUpdateTo(bo.getUpdateTo());
            q.setOrderBy(bo.getOrderBy() == null ? null : ORDER_WHITELIST.get(bo.getOrderBy()));
            q.setAsc(bo.getAsc());
            if (StringUtils.isNotBlank(bo.getHeatTag())) {
                List<Long> ids = enricher.productIdsByRel(spaceId, bo.getHeatTag()).stream()
                    .filter(onIds::contains).collect(Collectors.toList());
                if (ids.isEmpty()) {
                    return TableDataInfo.build(Collections.emptyList());
                }
                q.setIds(ids);
            }
        }
        P1Page<P1ProductDTO> p = productGateway.page(q);
        return new TableDataInfo<>(toCards(p.getRows(), spaceId), p.getTotal());
    }

    @Override
    public TsProductDetailVo detail(Long productId) {
        P1ProductDTO dto = productGateway.getById(productId);
        if (dto == null) {
            throw new ServiceException("产品不存在或已下架");
        }
        Long spaceId = SpaceContext.require();
        if (!"ON".equals(enricher.shelfStatusMap(spaceId, ShelfObjTypeEnum.PRODUCT, List.of(productId)).get(productId))) {
            throw new ServiceException("该产品未在本空间上架");
        }
        TsProductDetailVo vo = new TsProductDetailVo();
        copyCard(dto, vo);
        enrichOne(vo, spaceId);
        vo.setSpecDesc(dto.getSpecDesc());
        vo.setDataScope(dto.getDataScope());
        vo.setApiDoc(dto.getApiDoc());
        vo.setSampleJson(dto.getSampleJson());
        vo.setScenesJson(dto.getScenesJson());
        vo.setCasesJson(dto.getCasesJson());
        if (dto.getSubjectId() != null) {
            Set<Long> onIds = enricher.onShelfIds(spaceId, ShelfObjTypeEnum.PRODUCT);
            List<P1ProductDTO> others = productGateway.listBySubject(dto.getSubjectId()).stream()
                .filter(x -> !Objects.equals(x.getProductId(), productId) && onIds.contains(x.getProductId()))
                .limit(6).collect(Collectors.toList());
            vo.setRelatedProducts(toCards(others, spaceId));
        } else {
            vo.setRelatedProducts(Collections.emptyList());
        }
        sensitiveLogService.visit(ShelfObjTypeEnum.PRODUCT.getCode(), productId, spaceId);
        return vo;
    }

    @Override
    public List<TsProductCardVo> cardsByIds(List<Long> productIds) {
        if (productIds == null || productIds.isEmpty()) {
            return Collections.emptyList();
        }
        Map<Long, P1ProductDTO> map = productGateway.mapByIds(productIds);
        List<P1ProductDTO> ordered = productIds.stream().map(map::get).filter(Objects::nonNull).collect(Collectors.toList());
        return toCards(ordered, SpaceContext.current());
    }

    @Override
    public void setHeatTag(Long productId, String heatTag) {
        if (StringUtils.isNotBlank(heatTag) && !HEAT_TAGS.contains(heatTag)) {
            throw new ServiceException("热度标签取值非法");
        }
        Long spaceId = SpaceContext.require();
        if (!"ON".equals(enricher.shelfStatusMap(spaceId, ShelfObjTypeEnum.PRODUCT, List.of(productId)).get(productId))) {
            throw new ServiceException("仅可为本空间在架产品维护热度标签");
        }
        TsPrdSpaceRel rel = prdSpaceRelMapper.selectOne(Wrappers.<TsPrdSpaceRel>lambdaQuery()
            .eq(TsPrdSpaceRel::getSpaceId, spaceId).eq(TsPrdSpaceRel::getProductId, productId));
        if (rel == null) {
            rel = new TsPrdSpaceRel();
            rel.setSpaceId(spaceId);
            rel.setProductId(productId);
            rel.setHeatTag(StringUtils.trimToNull(heatTag));
            rel.setCreateBy(LoginHelper.getUserId());
            rel.setCreateTime(new Date());
            prdSpaceRelMapper.insert(rel);
        } else {
            rel.setHeatTag(StringUtils.trimToNull(heatTag));
            prdSpaceRelMapper.updateById(rel);
        }
    }

    // ------------------------------------------------------------------ private

    private List<TsProductCardVo> toCards(List<P1ProductDTO> dtos, Long spaceId) {
        if (dtos == null || dtos.isEmpty()) {
            return new ArrayList<>();
        }
        List<Long> ids = dtos.stream().map(P1ProductDTO::getProductId).collect(Collectors.toList());
        Map<Long, Long> visits = enricher.visitCountMap(ShelfObjTypeEnum.PRODUCT, ids);
        Map<Long, String> shelf = enricher.shelfStatusMap(spaceId, ShelfObjTypeEnum.PRODUCT, ids);
        Map<Long, TsPrdSpaceRel> rels = enricher.productRelMap(spaceId, ids);
        List<TsProductCardVo> out = new ArrayList<>(dtos.size());
        for (P1ProductDTO d : dtos) {
            TsProductCardVo v = new TsProductCardVo();
            copyCard(d, v);
            v.setVisitCount(visits.getOrDefault(d.getProductId(), 0L));
            v.setSpaceShelfStatus(shelf.get(d.getProductId()));
            TsPrdSpaceRel r = rels.get(d.getProductId());
            v.setHeatTag(r == null ? null : r.getHeatTag());
            out.add(v);
        }
        return out;
    }

    private void enrichOne(TsProductCardVo v, Long spaceId) {
        List<Long> one = List.of(v.getProductId());
        v.setVisitCount(enricher.visitCountMap(ShelfObjTypeEnum.PRODUCT, one).getOrDefault(v.getProductId(), 0L));
        v.setSpaceShelfStatus(enricher.shelfStatusMap(spaceId, ShelfObjTypeEnum.PRODUCT, one).get(v.getProductId()));
        TsPrdSpaceRel r = enricher.productRelMap(spaceId, one).get(v.getProductId());
        v.setHeatTag(r == null ? null : r.getHeatTag());
    }

    private void copyCard(P1ProductDTO d, TsProductCardVo v) {
        v.setProductId(d.getProductId());
        v.setProductCode(d.getProductCode());
        v.setProductName(d.getProductName());
        v.setProductType(d.getProductType());
        v.setIndustryCode(d.getIndustryCode());
        v.setSubjectId(d.getSubjectId());
        v.setSubjectName(d.getSubjectName());
        v.setDeliveryMode(d.getDeliveryMode());
        v.setPriceType(d.getPriceType());
        v.setPrice(d.getPrice());
        v.setPriceUnit(d.getPriceUnit());
        v.setProductDesc(d.getProductDesc());
        v.setVersion(d.getVersion());
        v.setTradeCount(d.getTradeCount());
        v.setTradeAmount(d.getTradeAmount());
        v.setUpdateTime(d.getUpdateTime());
    }
}
