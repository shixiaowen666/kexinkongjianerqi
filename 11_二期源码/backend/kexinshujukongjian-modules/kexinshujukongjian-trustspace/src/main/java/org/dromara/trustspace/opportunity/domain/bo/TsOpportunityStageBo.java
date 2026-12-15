package org.dromara.trustspace.opportunity.domain.bo;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 商机阶段推进入参（CONTACT → CONFIRM → QUOTE → NEGOTIATE，可回退；WON / LOST 走独立接口）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsOpportunityStageBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "商机 ID 不能为空")
    private Long opportunityId;

    @NotBlank(message = "目标阶段不能为空")
    private String toStage;

    /** 可同时调整赢率（空 = 阶段默认） */
    @Min(value = 0, message = "赢率 0–100") @Max(value = 100, message = "赢率 0–100")
    private Integer winRate;

    /** 可同时调整预计金额 */
    @DecimalMin(value = "0.01", message = "预计金额须大于 0")
    private BigDecimal expectedAmount;

    @NotBlank(message = "阶段说明不能为空")
    @Size(max = 500, message = "阶段说明不超过 500 字")
    private String description;
}
