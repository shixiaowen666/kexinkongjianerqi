package org.dromara.trustspace.stat.domain.bo;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

/**
 * 经营目标保存入参（按 空间 + 周期类型 + 周期值 + 指标 upsert）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatTargetBo {

    /** 0 = 全部空间 */
    @NotNull(message = "空间不能为空")
    private Long spaceId;

    @NotBlank(message = "周期类型不能为空")
    @Pattern(regexp = "MONTH|QUARTER|YEAR", message = "周期类型仅支持 MONTH / QUARTER / YEAR")
    private String periodType;

    @NotBlank(message = "周期值不能为空")
    @Pattern(regexp = "\\d{4}(-\\d{2}|-Q[1-4])?", message = "周期值格式应为 YYYY-MM / YYYY-Qn / YYYY")
    private String periodValue;

    @NotBlank(message = "指标不能为空")
    @Pattern(regexp = "order_count|order_amount|active_users|new_demands|new_partners|new_solutions|visit_count", message = "指标键不合法")
    private String metric;

    @NotNull(message = "目标值不能为空")
    @DecimalMin(value = "0", message = "目标值不能为负数")
    private BigDecimal targetValue;

    @Size(max = 200, message = "备注不超过 200 字")
    private String remark;
}
