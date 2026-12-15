package org.dromara.trustspace.demand.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * 需求转线索入参（契约与 W5 ts_clue 对齐）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandToClueBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "需求 ID 不能为空")
    private Long demandId;
    /** 线索名称；为空取需求名称 */
    @Size(max = 60, message = "线索名称不超过 60 字")
    private String clueName;
    @Size(max = 30, message = "联系人不超过 30 字")
    private String contactName;
    @Size(max = 30, message = "职务不超过 30 字")
    private String contactTitle;
    @Pattern(regexp = "^$|^1\\d{10}$", message = "联系电话须为 11 位手机号")
    private String contactPhone;
    /** A / B / C，默认 C */
    @Pattern(regexp = "^$|^[ABC]$", message = "线索等级取值 A/B/C")
    private String clueLevel;
    private BigDecimal budget;
    private LocalDate expectedDealDate;
    @Size(max = 1000, message = "合作意向不超过 1000 字")
    private String intention;
    /** 线索负责人；为空取认领人或当前登录人 */
    private Long ownerUserId;
}
