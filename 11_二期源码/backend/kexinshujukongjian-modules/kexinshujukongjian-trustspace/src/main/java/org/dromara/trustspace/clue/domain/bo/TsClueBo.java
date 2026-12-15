package org.dromara.trustspace.clue.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.*;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.clue.domain.TsClue;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 线索登记 / 编辑入参
 * <p>
 * 校验分组：AddGroup=登记；EditGroup=编辑（需携带 clueId）
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsClue.class, reverseConvertGenerate = false)
public class TsClueBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "线索 ID 不能为空", groups = EditGroup.class)
    private Long clueId;

    @Xss(message = "线索名称不能包含脚本字符")
    @NotBlank(message = "线索名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 60, message = "线索名称 2–60 字", groups = {AddGroup.class, EditGroup.class})
    private String clueName;

    @Xss(message = "客户名称不能包含脚本字符")
    @NotBlank(message = "客户名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 100, message = "客户名称不超过 100 字", groups = {AddGroup.class, EditGroup.class})
    private String customerName;

    @NotBlank(message = "线索来源不能为空", groups = {AddGroup.class, EditGroup.class})
    private String clueSource;

    /** 来源为 PARTNER 时必填（服务端校验） */
    private Long referrerPartnerId;
    private String referrerPartnerName;

    @NotBlank(message = "所属行业不能为空", groups = {AddGroup.class, EditGroup.class})
    private String industryCode;

    @NotBlank(message = "联系人不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 30, message = "联系人不超过 30 字", groups = {AddGroup.class, EditGroup.class})
    private String contactName;

    @Size(max = 30, message = "联系人职务不超过 30 字")
    private String contactTitle;

    @NotBlank(message = "联系电话不能为空", groups = {AddGroup.class, EditGroup.class})
    @Pattern(regexp = "^1\\d{10}$", message = "手机号须为 11 位", groups = {AddGroup.class, EditGroup.class})
    private String contactPhone;

    @NotBlank(message = "需求意向不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 1000, message = "需求意向不超过 1000 字", groups = {AddGroup.class, EditGroup.class})
    private String intention;

    @DecimalMin(value = "0", message = "预算不能为负数")
    private BigDecimal budget;

    private Date expectedDealDate;

    /** 负责人：为空则默认当前登录人 */
    private Long ownerUserId;

    @Pattern(regexp = "^[ABC]$", message = "线索等级须为 A / B / C", groups = {AddGroup.class, EditGroup.class})
    private String clueLevel;

    private Date nextFollowTime;

    /** 需求回链（W4 toClue 传入） */
    private Long demandId;
}
