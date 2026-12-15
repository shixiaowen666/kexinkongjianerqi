package org.dromara.trustspace.insight.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 业绩分析行（P12 团队 / 渠道排行；P13 看板维度行）
 * <p>
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
public class TsPerfRowVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @ExcelProperty(value = "排名")
    private Integer rank;
    /** 维度值：部门 ID / 用户 ID / 渠道码 / 行业码 / 地市 / 阶段码 */
    private String dimValue;
    @ExcelProperty(value = "团队 / 渠道")
    private String dimName;
    /** 行业维度附带主题色 */
    private String color;
    /** 团队维度：成员数（期内有线索 / 商机 / 项目的负责人去重） */
    @ExcelProperty(value = "人数")
    private Long memberCount = 0L;
    @ExcelProperty(value = "线索数")
    private Long clueCount = 0L;
    @ExcelProperty(value = "商机数")
    private Long oppCount = 0L;
    @ExcelProperty(value = "赢单数")
    private Long wonCount = 0L;
    @ExcelProperty(value = "输单数")
    private Long lostCount = 0L;
    /** 商机金额（期内创建商机 expected_amount 合计） */
    @ExcelProperty(value = "商机金额（元）")
    private BigDecimal oppAmount = BigDecimal.ZERO;
    /** 签约额（期内 WON 且 sign_date 在期内 sign_amount 合计） */
    @ExcelProperty(value = "签约额（元）")
    private BigDecimal signAmount = BigDecimal.ZERO;
    /** 上期签约额 / 环比 % */
    @ExcelProperty(value = "上期签约额（元）")
    private BigDecimal prevSignAmount = BigDecimal.ZERO;
    @ExcelProperty(value = "环比（%）")
    private BigDecimal ratio;
    /** 线索→商机转化率 %（oppCount / clueCount） */
    @ExcelProperty(value = "线索→商机转化率（%）")
    private BigDecimal convertRate;
    /** 赢单率 %（wonCount / (wonCount + lostCount)） */
    @ExcelProperty(value = "赢单率（%）")
    private BigDecimal winRate;
    /** 平均成交周期（天：WON 商机 sign_date − create_time 均值） */
    @ExcelProperty(value = "平均成交周期（天）")
    private BigDecimal avgCycleDays;
    /** 人均签约额（团队维度） */
    @ExcelProperty(value = "人均签约额（元）")
    private BigDecimal perCapita;
    /** 目标签约额 / 完成率 %（W6 ts_stat_target metric=sign_amount 有值时） */
    @ExcelProperty(value = "目标签约额（元）")
    private BigDecimal targetAmount;
    @ExcelProperty(value = "目标达成率（%）")
    private BigDecimal attainRate;
    /** 项目数 / 项目签约额（P13 负责人 / 行业维度附带） */
    @ExcelProperty(value = "项目数")
    private Long projectCount = 0L;
}
