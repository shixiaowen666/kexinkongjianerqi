package org.dromara.trustspace.opportunity.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 商机输单入参（原因必填）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsOpportunityLoseBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "商机 ID 不能为空")
    private Long opportunityId;

    /** 字典 ts_lose_reason：PRICE / MISMATCH / BUDGET_CANCEL / COMPETITOR / OTHER */
    @NotBlank(message = "输单原因不能为空")
    private String loseReason;

    @Size(max = 500, message = "输单说明不超过 500 字")
    private String loseDesc;
}
