package org.dromara.trustspace.opportunity.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 商机阶段变更历史 ts_opportunity_stage_log
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_opportunity_stage_log")
public class TsOpportunityStageLog implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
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
