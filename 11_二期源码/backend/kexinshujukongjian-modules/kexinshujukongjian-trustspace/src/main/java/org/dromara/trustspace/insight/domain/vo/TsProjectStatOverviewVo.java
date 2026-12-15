package org.dromara.trustspace.insight.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * 项目统计总览（P16）：项目数 / 合同金额 / 按时交付率 / 伙伴贡献占比 / 延期 & 风险数 + 状态分布 + 按期率趋势
 * <p>
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectStatOverviewVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String scope;
    private String scopeName;
    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    /** 期内立项项目数 / 合同金额 */
    private Long projectCount = 0L;
    private BigDecimal signAmount = BigDecimal.ZERO;
    private Long prevProjectCount = 0L;
    private BigDecimal prevSignAmount = BigDecimal.ZERO;
    /** 进行中（非终态）项目数 */
    private Long activeCount = 0L;
    /** 已交付 / 已结项数 */
    private Long deliveredCount = 0L;
    /** 按时交付率 %：已交付 / 结项项目中 actual_end ≤ plan_end 的占比 */
    private Long onTimeCount = 0L;
    private BigDecimal onTimeRate;
    /** 伙伴贡献占比 %：客户为生态伙伴（ts_partner 同名）的项目签约额 / 总签约额 */
    private BigDecimal partnerShare;
    private Long partnerProjectCount = 0L;
    /** 延期（非终态且 plan_end < today）/ 风险标记 数 */
    private Long delayedCount = 0L;
    private Long riskCount = 0L;
    /** 健康项目占比 %：非终态中既不延期也无风险 */
    private BigDecimal healthyRate;
    /** 状态分布：status / name / count / amount */
    private List<Map<String, Object>> statusDist;
    /** 按期交付率季度趋势：label / total / onTime / rate */
    private List<Map<String, Object>> onTimeTrend;
    /** 延期口径说明 */
    private String delayRule;
}
