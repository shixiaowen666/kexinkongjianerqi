package org.dromara.trustspace.insight.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 项目统计下钻行（P16：行业 / 区域 / 伙伴 / 时间 四维）
 * <p>
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectStatDrillVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Integer rank;
    private String dimValue;
    private String dimName;
    private String color;
    private Long projectCount = 0L;
    private BigDecimal signAmount = BigDecimal.ZERO;
    private Long activeCount = 0L;
    private Long deliveredCount = 0L;
    private Long onTimeCount = 0L;
    private BigDecimal onTimeRate;
    private Long delayedCount = 0L;
    private Long riskCount = 0L;
    /** 签约额占比 % */
    private BigDecimal percent;
}
