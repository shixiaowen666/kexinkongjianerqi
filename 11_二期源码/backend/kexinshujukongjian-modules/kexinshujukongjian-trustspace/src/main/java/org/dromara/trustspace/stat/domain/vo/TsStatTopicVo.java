package org.dromara.trustspace.stat.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * P22 深度专题：专题（TRADE / DEMAND / PARTNER / PRODUCT）× 维度（INDUSTRY / REGION / TYPE / TIME）的表格 + 合计
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatTopicVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String topic;
    private String dim;
    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    /** 主指标键：orderAmount / demandCount / partnerCount / orderCount */
    private String primaryMetric;
    /** 排序方式 AMOUNT / COUNT / MOM */
    private String sortBy;
    private Long totalCount;
    private BigDecimal totalAmount;
    private List<TsStatTopItemVo> rows;
}
