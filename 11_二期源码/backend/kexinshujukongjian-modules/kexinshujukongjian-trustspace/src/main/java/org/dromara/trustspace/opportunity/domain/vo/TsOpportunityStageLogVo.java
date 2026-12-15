package org.dromara.trustspace.opportunity.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.opportunity.domain.TsOpportunityStageLog;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 商机阶段变更历史视图对象
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsOpportunityStageLog.class)
public class TsOpportunityStageLogVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long logId;
    private Long opportunityId;
    private String fromStage;
    private String toStage;
    private BigDecimal amountBefore;
    private BigDecimal amountAfter;
    private String description;
    private Long operatorId;
    private String operatorName;
    private Date operateTime;
}
