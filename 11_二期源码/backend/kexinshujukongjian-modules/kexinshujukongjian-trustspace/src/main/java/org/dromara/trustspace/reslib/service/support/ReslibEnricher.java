package org.dromara.trustspace.reslib.service.support;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.trustspace.common.domain.TsVisitLog;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.common.mapper.TsVisitLogMapper;
import org.dromara.trustspace.reslib.domain.TsPrdSpaceRel;
import org.dromara.trustspace.reslib.mapper.TsPrdSpaceRelMapper;
import org.dromara.trustspace.shelf.domain.TsShelfItem;
import org.dromara.trustspace.shelf.mapper.TsShelfItemMapper;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 运营资源库公共富化：近 30 天访问量 / 当前空间在架状态 / 产品热度与预置
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class ReslibEnricher {

    /** 访问量统计窗口（天），PRD：近 30 天 */
    public static final int VISIT_WINDOW_DAYS = 30;

    private final TsVisitLogMapper visitLogMapper;
    private final TsShelfItemMapper shelfItemMapper;
    private final TsPrdSpaceRelMapper prdSpaceRelMapper;

    /** objId -> 近 30 天访问量（全空间口径） */
    public Map<Long, Long> visitCountMap(ShelfObjTypeEnum type, Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyMap();
        }
        Date from = Date.from(LocalDate.now().minusDays(VISIT_WINDOW_DAYS - 1L).atStartOfDay(ZoneId.systemDefault()).toInstant());
        List<Map<String, Object>> rows = visitLogMapper.selectMaps(Wrappers.<TsVisitLog>query()
            .select("obj_id", "count(1) as cnt")
            .eq("obj_type", type.getCode())
            .ge("visit_time", from)
            .in("obj_id", ids)
            .groupBy("obj_id"));
        Map<Long, Long> m = new HashMap<>();
        for (Map<String, Object> r : rows) {
            m.put(((Number) r.get("obj_id")).longValue(), ((Number) r.get("cnt")).longValue());
        }
        return m;
    }

    /** objId -> 当前空间在架状态（ON/OFF/AUDITING）；spaceId 为空返回空表 */
    public Map<Long, String> shelfStatusMap(Long spaceId, ShelfObjTypeEnum type, Collection<Long> ids) {
        if (spaceId == null || ids == null || ids.isEmpty()) {
            return Collections.emptyMap();
        }
        return shelfItemMapper.selectList(Wrappers.<TsShelfItem>lambdaQuery()
                .select(TsShelfItem::getObjId, TsShelfItem::getShelfStatus)
                .eq(TsShelfItem::getSpaceId, spaceId).eq(TsShelfItem::getObjType, type.getCode()).in(TsShelfItem::getObjId, ids))
            .stream().collect(Collectors.toMap(TsShelfItem::getObjId, TsShelfItem::getShelfStatus, (a, b) -> a));
    }

    /** 当前空间在架（ON）的对象 ID 集合 */
    public Set<Long> onShelfIds(Long spaceId, ShelfObjTypeEnum type) {
        if (spaceId == null) {
            return Collections.emptySet();
        }
        return shelfItemMapper.selectList(Wrappers.<TsShelfItem>lambdaQuery().select(TsShelfItem::getObjId)
                .eq(TsShelfItem::getSpaceId, spaceId).eq(TsShelfItem::getObjType, type.getCode()).eq(TsShelfItem::getShelfStatus, "ON"))
            .stream().map(TsShelfItem::getObjId).collect(Collectors.toSet());
    }

    /** productId -> 空间绑定（热度 / 预置） */
    public Map<Long, TsPrdSpaceRel> productRelMap(Long spaceId, Collection<Long> productIds) {
        if (spaceId == null || productIds == null || productIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return prdSpaceRelMapper.selectList(Wrappers.<TsPrdSpaceRel>lambdaQuery()
                .eq(TsPrdSpaceRel::getSpaceId, spaceId).in(TsPrdSpaceRel::getProductId, productIds))
            .stream().collect(Collectors.toMap(TsPrdSpaceRel::getProductId, Function.identity(), (a, b) -> a));
    }

    /** 当前空间带某热度标签（或任意绑定）的产品 ID */
    public List<Long> productIdsByRel(Long spaceId, String heatTag) {
        if (spaceId == null) {
            return Collections.emptyList();
        }
        return prdSpaceRelMapper.selectList(Wrappers.<TsPrdSpaceRel>lambdaQuery().select(TsPrdSpaceRel::getProductId)
                .eq(TsPrdSpaceRel::getSpaceId, spaceId)
                .eq(heatTag != null && !heatTag.isBlank(), TsPrdSpaceRel::getHeatTag, heatTag))
            .stream().map(TsPrdSpaceRel::getProductId).collect(Collectors.toList());
    }
}
