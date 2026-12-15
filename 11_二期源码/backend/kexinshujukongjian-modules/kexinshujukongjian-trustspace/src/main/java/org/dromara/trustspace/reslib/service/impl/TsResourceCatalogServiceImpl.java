package org.dromara.trustspace.reslib.service.impl;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ResourceDTO;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.phase1.gateway.Phase1ResourceGateway;
import org.dromara.trustspace.reslib.domain.bo.TsResourceQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsProductCardVo;
import org.dromara.trustspace.reslib.domain.vo.TsResourceCardVo;
import org.dromara.trustspace.reslib.domain.vo.TsResourceDetailVo;
import org.dromara.trustspace.reslib.service.ITsProductCatalogService;
import org.dromara.trustspace.reslib.service.ITsResourceCatalogService;
import org.dromara.trustspace.reslib.service.support.ReslibEnricher;
import org.springframework.stereotype.Service;

import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 数据资源目录实现：目录 = 当前空间 ts_shelf_item(RESOURCE, ON) 的对象，一期字段经 Gateway 读取，二期叠加访问量
 * <p>
 * 版本：v2.1.0  创建：AI研发  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-7：列表 / 详情强制限定当前空间在架 ON；移除便捷申请 / 申请记录 / 预置上架
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsResourceCatalogServiceImpl implements ITsResourceCatalogService {

    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "visitCount", "visit_count", "updateTime", "update_time", "resourceName", "resource_name");
    private final Phase1ResourceGateway resourceGateway;
    private final Phase1ProductGateway productGateway;
    private final ReslibEnricher enricher;
    private final SensitiveLogService sensitiveLogService;
    private final ITsProductCatalogService productCatalogService;

    @Override
    public TableDataInfo<TsResourceCardVo> page(TsResourceQueryBo bo, PageQuery pageQuery) {
        Long spaceId = SpaceContext.require();
        // F-7：目录只展示当前空间在架 ON 的资源；一期全量仅在 P07 上架候选中出现
        Set<Long> onIds = enricher.onShelfIds(spaceId, ShelfObjTypeEnum.RESOURCE);
        if (onIds.isEmpty()) {
            return TableDataInfo.build(Collections.emptyList());
        }
        P1PageQuery q = new P1PageQuery();
        q.setIds(new ArrayList<>(onIds));
        q.setPageNum(pageQuery.getPageNum() == null ? 1 : pageQuery.getPageNum());
        q.setPageSize(Math.min(pageQuery.getPageSize() == null ? 12 : pageQuery.getPageSize(), TsConstants.MAX_PAGE_SIZE));
        if (bo != null) {
            q.setKeyword(StringUtils.substring(StringUtils.trimToNull(bo.getKeyword()), 0, 50));
            q.setTypes(bo.getTypes());
            q.setCategoryL1(bo.getCategoryL1());
            q.setCategoryL2(bo.getCategoryL2());
            q.setSourceDept(bo.getSourceDept());
            q.setSecurityLevels(bo.getSecurityLevels());
            q.setDataScale(bo.getDataScale());
            q.setUpdateFrom(bo.getUpdateFrom());
            q.setUpdateTo(bo.getUpdateTo());
            if (bo.getUpdateFrom() != null && bo.getUpdateTo() != null
                && ChronoUnit.DAYS.between(bo.getUpdateFrom().toInstant(), bo.getUpdateTo().toInstant()) > TsConstants.MAX_PERIOD_DAYS) {
                throw new ServiceException("更新时间跨度不得超过 365 天");
            }
            String ob = bo.getOrderBy() == null ? null : ORDER_WHITELIST.get(bo.getOrderBy());
            // visit_count 为二期口径，一期 Gateway 不识别；此时按 update_time 取后在内存按访问量排序
            q.setOrderBy("visit_count".equals(ob) ? "update_time" : ob);
            q.setAsc(bo.getAsc());
        }
        P1Page<P1ResourceDTO> p = resourceGateway.page(q);
        List<TsResourceCardVo> rows = toCards(p.getRows(), spaceId);
        if (bo != null && "visitCount".equals(bo.getOrderBy())) {
            Comparator<TsResourceCardVo> c = Comparator.comparing(v -> Optional.ofNullable(v.getVisitCount()).orElse(0L));
            rows.sort(Boolean.TRUE.equals(bo.getAsc()) ? c : c.reversed());
        }
        return new TableDataInfo<>(rows, p.getTotal());
    }

    @Override
    public List<Map<String, Object>> categoryTree() {
        return resourceGateway.categoryTree();
    }

    @Override
    public TsResourceDetailVo detail(Long resourceId) {
        P1ResourceDTO dto = resourceGateway.getById(resourceId);
        if (dto == null) {
            throw new ServiceException("资源不存在或已下架");
        }
        Long spaceId = SpaceContext.require();
        String shelfStatus = enricher.shelfStatusMap(spaceId, ShelfObjTypeEnum.RESOURCE, List.of(resourceId)).get(resourceId);
        if (!"ON".equals(shelfStatus)) {
            throw new ServiceException("该资源未在本空间上架");
        }
        TsResourceDetailVo vo = new TsResourceDetailVo();
        copyCard(dto, vo);
        vo.setVisitCount(enricher.visitCountMap(ShelfObjTypeEnum.RESOURCE, List.of(resourceId)).getOrDefault(resourceId, 0L));
        vo.setSpaceShelfStatus(shelfStatus);
        vo.setProviderName(dto.getProviderName());
        vo.setProviderContactMasked(MaskUtils.phone(dto.getProviderContact()));
        vo.setSampleJson(dto.getSampleJson());
        vo.setFields(resourceGateway.listFields(resourceId));
        if (dto.getSubjectId() != null) {
            // 关联产品同样只给当前空间在架 ON 的
            Set<Long> onProducts = enricher.onShelfIds(spaceId, ShelfObjTypeEnum.PRODUCT);
            List<Long> pids = productGateway.listBySubject(dto.getSubjectId()).stream()
                .map(p -> p.getProductId()).filter(onProducts::contains).limit(6).collect(Collectors.toList());
            vo.setRelatedProducts(productCatalogService.cardsByIds(pids));
        } else {
            vo.setRelatedProducts(Collections.emptyList());
        }
        sensitiveLogService.visit(ShelfObjTypeEnum.RESOURCE.getCode(), resourceId, spaceId);
        return vo;
    }

    // ------------------------------------------------------------------ private

    private List<TsResourceCardVo> toCards(List<P1ResourceDTO> dtos, Long spaceId) {
        if (dtos == null || dtos.isEmpty()) {
            return new ArrayList<>();
        }
        List<Long> ids = dtos.stream().map(P1ResourceDTO::getResourceId).collect(Collectors.toList());
        Map<Long, Long> visits = enricher.visitCountMap(ShelfObjTypeEnum.RESOURCE, ids);
        Map<Long, String> shelf = enricher.shelfStatusMap(spaceId, ShelfObjTypeEnum.RESOURCE, ids);
        List<TsResourceCardVo> out = new ArrayList<>(dtos.size());
        for (P1ResourceDTO d : dtos) {
            TsResourceCardVo v = new TsResourceCardVo();
            copyCard(d, v);
            v.setVisitCount(visits.getOrDefault(d.getResourceId(), 0L));
            v.setSpaceShelfStatus(shelf.get(d.getResourceId()));
            out.add(v);
        }
        return out;
    }

    private void copyCard(P1ResourceDTO d, TsResourceCardVo v) {
        v.setResourceId(d.getResourceId());
        v.setResourceCode(d.getResourceCode());
        v.setResourceName(d.getResourceName());
        v.setResourceType(d.getResourceType());
        v.setCategoryL1(d.getCategoryL1());
        v.setCategoryL2(d.getCategoryL2());
        v.setIndustryCode(d.getIndustryCode());
        v.setSourceDept(d.getSourceDept());
        v.setSubjectId(d.getSubjectId());
        v.setSubjectName(d.getSubjectName());
        v.setBusinessDesc(d.getBusinessDesc());
        v.setUpdateFreq(d.getUpdateFreq());
        v.setDataScale(d.getDataScale());
        v.setDataScaleDesc(d.getDataScaleDesc());
        v.setSecurityLevel(d.getSecurityLevel());
        v.setUpdateTime(d.getUpdateTime());
    }
}
