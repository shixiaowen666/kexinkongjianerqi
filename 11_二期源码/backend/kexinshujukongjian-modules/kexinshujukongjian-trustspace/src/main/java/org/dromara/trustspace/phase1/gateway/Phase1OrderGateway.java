package org.dromara.trustspace.phase1.gateway;

import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.dromara.trustspace.phase1.dto.P1OrderStatDTO;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;

import java.time.LocalDate;
import java.util.List;

/**
 * 一期能力适配层 · 订单（累计订单数 / 交易额 / 趋势 / 下单）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface Phase1OrderGateway {

    P1Page<P1OrderDTO> page(P1PageQuery query);

    P1OrderDTO getById(Long orderId);

    P1OrderDTO getByNo(String orderNo);

    /** 周期内按天聚合（固定日期升序，缺日补零由调用方处理） */
    List<P1OrderStatDTO> dailyStat(Long spaceId, LocalDate from, LocalDate to);

    /** 周期内汇总（订单数 + 交易额） */
    P1OrderStatDTO sumStat(Long spaceId, LocalDate from, LocalDate to);

    /** 产品累计交易额 */
    java.math.BigDecimal productTradeAmount(Long productId);

    /** 门户下单（本地实现写 ts_p1_order；远程实现调用一期下单接口） */
    P1OrderDTO createOrder(P1OrderDTO order);
}
