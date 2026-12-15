package org.dromara.trustspace.insight.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.List;

/**
 * 洞察趋势（x 轴 + 多序列）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsInsightTrendVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    /** DAY / WEEK / MONTH */
    private String granularity;
    private List<String> x;
    private List<Series> series;

    @Data
    public static class Series implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String name;
        private String key;
        private List<Number> data;
    }
}
