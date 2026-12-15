package org.dromara.trustspace.insight.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * 洞察结论摘要（规则模板生成）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsInsightSummaryVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private Long totalDemands;
    private Long prevDemands;
    private BigDecimal ratio;
    private BigDecimal totalExpectedValue;
    /** 转化商机数：ts_opportunity.demand_id 关联到周期内需求的商机数（o.del_flag='0'） */
    private Long convertedOpps;
    /** 转化率 %：convertedOpps / totalDemands（分母 0 为 null） */
    private BigDecimal convertRate;
    private Long unclaimed;
    private Long following;
    private String hotIndustryCode;
    private String hotIndustryName;
    private String hotTypeCode;
    private String hotTypeName;
    /** 缺口最大的行业 */
    private String gapIndustryName;
    private Long gapValue;
    /** 结论段落 */
    private List<String> conclusions;
    /** 建议 */
    private List<String> suggestions;
}
