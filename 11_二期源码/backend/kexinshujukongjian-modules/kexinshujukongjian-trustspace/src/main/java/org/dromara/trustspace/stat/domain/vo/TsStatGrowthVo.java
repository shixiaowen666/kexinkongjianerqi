package org.dromara.trustspace.stat.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * P23 规模与增长：指标当期 / 对比期（YOY 同比 / MOM 环比）/ 目标达成 + 增长曲线 + 贡献度（帕累托）+ 结构变化
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatGrowthVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String metric;
    private String metricLabel;
    private String compare;
    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private LocalDate compareStart;
    private LocalDate compareEnd;
    private BigDecimal current;
    private BigDecimal compareValue;
    /** 增长率 %（对比期为 0 时 null） */
    private BigDecimal growthRate;
    /** 目标：按 period 命中的 ts_stat_target（本月 → MONTH，本年 → YEAR；其他周期按覆盖月份求和） */
    private String targetPeriodType;
    private String targetPeriodValue;
    private BigDecimal targetValue;
    /** 达成率 % = current / targetValue（目标为空或 0 时 null） */
    private BigDecimal achieveRate;
    /** 增长曲线：当期与对比期按粒度对齐 */
    private List<TsStatTrendPointVo> curve;
    private List<TsStatTrendPointVo> compareCurve;
    /** 拆解维度 INDUSTRY / REGION / PARTNER / PRODUCT */
    private String dim;
    /** 贡献度 / 结构所用指标键（维表仅订单类，非订单指标回退 orderCount） */
    private String contributionMetric;
    /** 贡献度（帕累托，按拆解维度） */
    private List<TsStatTopItemVo> contribution;
    /** 结构变化：当期 vs 对比期各维度占比（≤30 维） */
    private List<TsStatStructureVo> structure;
}
