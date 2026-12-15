package org.dromara.trustspace.opportunity.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.*;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.opportunity.domain.TsOpportunity;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 商机新建 / 编辑入参
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsOpportunity.class, reverseConvertGenerate = false)
public class TsOpportunityBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "商机 ID 不能为空", groups = EditGroup.class)
    private Long opportunityId;

    @Xss(message = "商机名称不能包含脚本字符")
    @NotBlank(message = "商机名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 60, message = "商机名称 2–60 字", groups = {AddGroup.class, EditGroup.class})
    private String opportunityName;

    /** 直接新建时可选关联线索 / 需求 */
    private Long clueId;
    private Long demandId;

    @Xss(message = "客户名称不能包含脚本字符")
    @NotBlank(message = "客户名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 100, message = "客户名称不超过 100 字", groups = {AddGroup.class, EditGroup.class})
    private String customerName;

    @NotBlank(message = "所属行业不能为空", groups = {AddGroup.class, EditGroup.class})
    private String industryCode;

    /** 赢率：为空则取阶段默认 */
    @Min(value = 0, message = "赢率 0–100") @Max(value = 100, message = "赢率 0–100")
    private Integer winRate;

    @NotNull(message = "预计金额不能为空", groups = {AddGroup.class, EditGroup.class})
    @DecimalMin(value = "0.01", message = "预计金额须大于 0", groups = {AddGroup.class, EditGroup.class})
    private BigDecimal expectedAmount;

    @NotNull(message = "预计签约日期不能为空", groups = {AddGroup.class, EditGroup.class})
    private Date expectedSignDate;

    @Size(max = 200, message = "竞争对手不超过 200 字")
    private String competitors;
    @Size(max = 30, message = "决策人不超过 30 字")
    private String decisionMaker;
    @Size(max = 30, message = "决策人职务不超过 30 字")
    private String decisionTitle;

    @Size(max = 10, message = "关联产品不超过 10 个")
    private List<Long> productIdList;

    /** 负责人：为空则默认当前登录人 */
    private Long ownerUserId;

    /** 协同人（≤5，不含负责人） */
    @Size(max = 5, message = "协同人不超过 5 人")
    private List<Long> memberUserIds;
}
