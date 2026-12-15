package org.dromara.trustspace.insight.domain.vo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 洞察通用条目（名称 / 编码 / 数量 / 金额 / 环比 / 占比）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TsInsightItemVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private String code;
    private String name;
    private Long count;
    private BigDecimal amount;
    /** 上期数量 */
    private Long prevCount;
    /** 环比 %（上期 0 → null） */
    private BigDecimal ratio;
    /** 占比 % */
    private BigDecimal share;
    /** 排名 */
    private Integer rank;
    /** 附加说明（如代表需求） */
    private String extra;
    /** 类型分布：该类型转化商机数 / 转化率 %（分母 0 为 null） */
    private Long convertedOpps;
    private BigDecimal convertRate;
}
