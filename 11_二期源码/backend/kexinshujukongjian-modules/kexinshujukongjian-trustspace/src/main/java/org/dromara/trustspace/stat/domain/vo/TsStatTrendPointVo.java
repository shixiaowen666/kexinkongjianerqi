package org.dromara.trustspace.stat.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * 趋势点（按日 / 周 / 月聚合自 ts_stat_daily）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatTrendPointVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private LocalDate date;
    /** 粒度为 WEEK / MONTH 时的显示标签（yyyy-Wnn / yyyy-MM），DAY 为 yyyy-MM-dd */
    private String label;
    private Long orderCount = 0L;
    private BigDecimal orderAmount = BigDecimal.ZERO;
    private Long activeUsers = 0L;
    private Long newDemands = 0L;
    private Long newPartners = 0L;
    private Long newSolutions = 0L;
    private Long visitCount = 0L;
}
