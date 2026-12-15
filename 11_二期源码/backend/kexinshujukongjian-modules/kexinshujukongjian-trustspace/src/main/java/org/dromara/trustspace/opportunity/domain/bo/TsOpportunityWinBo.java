package org.dromara.trustspace.opportunity.domain.bo;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 商机赢单入参：必须关联一期订单；同事务回填 sign_date / sign_amount 并自动生成项目
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsOpportunityWinBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "商机 ID 不能为空")
    private Long opportunityId;

    @NotBlank(message = "赢单必须关联一期订单")
    @Size(max = 40, message = "订单号不合法")
    private String orderNo;

    /** 签约金额：为空则取订单金额 */
    @DecimalMin(value = "0.01", message = "签约金额须大于 0")
    private BigDecimal signAmount;

    /** 签约日期：为空则取今日 */
    private Date signDate;

    /** 项目计划（为空则：开始 = 签约日，结束 = 签约日 + 90 天） */
    private Date planStartDate;
    private Date planEndDate;

    @Size(max = 2000, message = "交付内容不超过 2000 字")
    private String deliveryContent;

    @Size(max = 500, message = "说明不超过 500 字")
    private String description;
}
