package org.dromara.trustspace.phase1.dto;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * 一期订单统计 DTO（按天聚合：日期 + 订单数 + 交易额）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class P1OrderStatDTO implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private LocalDate statDate;
    private Long orderCount;
    private BigDecimal orderAmount;
}
