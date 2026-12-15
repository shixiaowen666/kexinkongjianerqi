package org.dromara.trustspace.phase1.impl.local;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.phase1.domain.TsP1Product;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ProductDTO;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.phase1.mapper.TsP1ProductMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 一期产品适配 · 本地实现
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.phase1", name = "mode", havingValue = "local", matchIfMissing = true)
public class LocalProductGatewayImpl implements Phase1ProductGateway {

    private static final Set<String> ORDER_WHITELIST = Set.of("trade_count", "price", "update_time", "trade_amount");

    private final TsP1ProductMapper productMapper;

    @Override
    public P1Page<P1ProductDTO> page(P1PageQuery q) {
        LambdaQueryWrapper<TsP1Product> lqw = Wrappers.lambdaQuery();
        lqw.eq(TsP1Product::getShelfStatus, "ON");
        if (StringUtils.isNotBlank(q.getKeyword())) {
            String kw = StringUtils.substring(q.getKeyword(), 0, 50);
            lqw.and(w -> w.likeRight(TsP1Product::getProductName, kw).or().likeRight(TsP1Product::getProductCode, kw));
        }
        lqw.eq(StringUtils.isNotBlank(q.getIndustryCode()), TsP1Product::getIndustryCode, q.getIndustryCode());
        lqw.in(q.getDeliveryModes() != null && !q.getDeliveryModes().isEmpty(), TsP1Product::getDeliveryMode, q.getDeliveryModes());
        lqw.eq(q.getSubjectId() != null, TsP1Product::getSubjectId, q.getSubjectId());
        lqw.in(q.getIds() != null && !q.getIds().isEmpty(), TsP1Product::getProductId, q.getIds());
        lqw.ge(q.getPriceMin() != null, TsP1Product::getPrice, q.getPriceMin());
        lqw.le(q.getPriceMax() != null, TsP1Product::getPrice, q.getPriceMax());
        lqw.ge(q.getUpdateFrom() != null, TsP1Product::getUpdateTime, q.getUpdateFrom());
        lqw.le(q.getUpdateTo() != null, TsP1Product::getUpdateTime, q.getUpdateTo());
        String orderBy = StringUtils.isNotBlank(q.getOrderBy()) && ORDER_WHITELIST.contains(q.getOrderBy()) ? q.getOrderBy() : "";
        boolean asc = Boolean.TRUE.equals(q.getAsc());
        switch (orderBy) {
            case "trade_count" -> lqw.orderBy(true, asc, TsP1Product::getTradeCount);
            case "trade_amount" -> lqw.orderBy(true, asc, TsP1Product::getTradeAmount);
            case "price" -> lqw.orderBy(true, asc, TsP1Product::getPrice);
            case "update_time" -> lqw.orderBy(true, asc, TsP1Product::getUpdateTime);
            // 默认综合排序：热度（交易量）+ 更新时间
            default -> lqw.orderByDesc(TsP1Product::getTradeCount).orderByDesc(TsP1Product::getUpdateTime);
        }
        Page<TsP1Product> page = productMapper.selectPage(new Page<>(q.getPageNum(), q.getPageSize()), lqw);
        return P1Page.of(page.getRecords().stream().map(p -> MapstructUtils.convert(p, P1ProductDTO.class)).collect(Collectors.toList()), page.getTotal());
    }

    @Override
    public P1ProductDTO getById(Long productId) {
        TsP1Product p = productMapper.selectById(productId);
        return p == null ? null : MapstructUtils.convert(p, P1ProductDTO.class);
    }

    @Override
    public Map<Long, P1ProductDTO> mapByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyMap();
        }
        return productMapper.selectByIds(ids).stream().map(p -> MapstructUtils.convert(p, P1ProductDTO.class))
            .collect(Collectors.toMap(P1ProductDTO::getProductId, Function.identity(), (a, b) -> a));
    }

    @Override
    public List<P1ProductDTO> listBySubject(Long subjectId) {
        return productMapper.selectList(Wrappers.<TsP1Product>lambdaQuery().eq(TsP1Product::getSubjectId, subjectId)
                .eq(TsP1Product::getShelfStatus, "ON").orderByDesc(TsP1Product::getTradeAmount))
            .stream().map(p -> MapstructUtils.convert(p, P1ProductDTO.class)).collect(Collectors.toList());
    }
}
