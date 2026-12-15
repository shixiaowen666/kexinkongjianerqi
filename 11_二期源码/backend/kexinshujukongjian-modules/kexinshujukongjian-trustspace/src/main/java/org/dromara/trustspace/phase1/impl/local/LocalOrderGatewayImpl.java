package org.dromara.trustspace.phase1.impl.local;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.phase1.domain.TsP1Order;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.dromara.trustspace.phase1.dto.P1OrderStatDTO;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.dromara.trustspace.phase1.mapper.TsP1OrderMapper;
import org.dromara.trustspace.phase1.mapper.TsP1OrderStatMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 一期订单适配 · 本地实现
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.phase1", name = "mode", havingValue = "local", matchIfMissing = true)
public class LocalOrderGatewayImpl implements Phase1OrderGateway {

    private final TsP1OrderMapper orderMapper;
    private final TsP1OrderStatMapper statMapper;

    @Override
    public P1Page<P1OrderDTO> page(P1PageQuery q) {
        LambdaQueryWrapper<TsP1Order> lqw = Wrappers.lambdaQuery();
        lqw.eq(q.getSpaceId() != null, TsP1Order::getSpaceId, q.getSpaceId());
        lqw.eq(StringUtils.isNotBlank(q.getOrderStatus()), TsP1Order::getOrderStatus, q.getOrderStatus());
        lqw.eq(q.getSubjectId() != null, TsP1Order::getSellerSubject, q.getSubjectId());
        lqw.in(q.getIds() != null && !q.getIds().isEmpty(), TsP1Order::getProductId, q.getIds());
        if (StringUtils.isNotBlank(q.getKeyword())) {
            lqw.and(w -> w.likeRight(TsP1Order::getOrderNo, q.getKeyword()).or().like(TsP1Order::getProductName, q.getKeyword())
                .or().like(TsP1Order::getBuyerName, q.getKeyword()));
        }
        lqw.ge(q.getOrderFrom() != null, TsP1Order::getOrderTime, q.getOrderFrom());
        lqw.le(q.getOrderTo() != null, TsP1Order::getOrderTime, q.getOrderTo());
        lqw.orderByDesc(TsP1Order::getOrderTime);
        Page<TsP1Order> page = orderMapper.selectPage(new Page<>(q.getPageNum(), q.getPageSize()), lqw);
        return P1Page.of(page.getRecords().stream().map(o -> MapstructUtils.convert(o, P1OrderDTO.class)).collect(Collectors.toList()), page.getTotal());
    }

    @Override
    public P1OrderDTO getById(Long orderId) {
        TsP1Order o = orderMapper.selectById(orderId);
        return o == null ? null : MapstructUtils.convert(o, P1OrderDTO.class);
    }

    @Override
    public P1OrderDTO getByNo(String orderNo) {
        TsP1Order o = orderMapper.selectOne(Wrappers.<TsP1Order>lambdaQuery().eq(TsP1Order::getOrderNo, orderNo).last("limit 1"));
        return o == null ? null : MapstructUtils.convert(o, P1OrderDTO.class);
    }

    @Override
    public List<P1OrderStatDTO> dailyStat(Long spaceId, LocalDate from, LocalDate to) {
        return statMapper.dailyStat(spaceId, from, to);
    }

    @Override
    public P1OrderStatDTO sumStat(Long spaceId, LocalDate from, LocalDate to) {
        P1OrderStatDTO s = statMapper.sumStat(spaceId, from, to);
        if (s == null) {
            s = new P1OrderStatDTO();
            s.setOrderCount(0L);
            s.setOrderAmount(BigDecimal.ZERO);
        }
        return s;
    }

    @Override
    public BigDecimal productTradeAmount(Long productId) {
        BigDecimal v = statMapper.productTradeAmount(productId);
        return v == null ? BigDecimal.ZERO : v;
    }

    @Override
    public P1OrderDTO createOrder(P1OrderDTO dto) {
        TsP1Order o = MapstructUtils.convert(dto, TsP1Order.class);
        if (o.getOrderTime() == null) {
            o.setOrderTime(new Date());
        }
        o.setCreateTime(new Date());
        o.setUpdateTime(new Date());
        if (StringUtils.isBlank(o.getOrderStatus())) {
            o.setOrderStatus("CREATED");
        }
        orderMapper.insert(o);
        return MapstructUtils.convert(o, P1OrderDTO.class);
    }
}
