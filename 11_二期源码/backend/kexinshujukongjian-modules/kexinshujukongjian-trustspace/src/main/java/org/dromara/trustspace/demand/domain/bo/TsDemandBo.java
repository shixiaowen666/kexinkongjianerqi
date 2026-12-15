package org.dromara.trustspace.demand.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.*;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.demand.domain.TsDemand;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * 需求录入 / 编辑 业务对象（STAFF 来源；门户发布复用同一 Bo）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsDemand.class, reverseConvertGenerate = false)
public class TsDemandBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "需求 ID 不能为空", groups = EditGroup.class)
    private Long demandId;

    /** 归属子空间；为空取 X-Space-Id */
    private Long spaceId;

    @Xss(message = "需求名称不能包含脚本字符")
    @NotBlank(message = "需求名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 60, message = "需求名称 2–60 字", groups = {AddGroup.class, EditGroup.class})
    private String demandName;

    /** PARTNER / CUSTOMER */
    private String proposerType;
    private Long proposerId;

    @NotBlank(message = "提出方名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 100, message = "提出方名称不超过 100 字", groups = {AddGroup.class, EditGroup.class})
    private String proposerName;

    @NotBlank(message = "所属行业不能为空", groups = {AddGroup.class, EditGroup.class})
    private String industryCode;

    @NotBlank(message = "需求类型不能为空", groups = {AddGroup.class, EditGroup.class})
    private String demandType;

    private String urgency;

    @DecimalMin(value = "0", message = "预期价值不能为负", groups = {AddGroup.class, EditGroup.class})
    private BigDecimal expectedValue;
    @DecimalMin(value = "0", message = "预算下限不能为负", groups = {AddGroup.class, EditGroup.class})
    private BigDecimal budgetMin;
    @DecimalMin(value = "0", message = "预算上限不能为负", groups = {AddGroup.class, EditGroup.class})
    private BigDecimal budgetMax;

    @NotBlank(message = "需求描述不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 2000, message = "需求描述不超过 2000 字", groups = {AddGroup.class, EditGroup.class})
    private String description;

    private LocalDate expectedDate;

    /** 归属部门（待认领队列按此分发）；为空取当前登录人部门 */
    private Long ownerDeptId;

    @Size(max = 200, message = "标签总长不超过 200 字", groups = {AddGroup.class, EditGroup.class})
    private String tags;

    @Size(max = 30, message = "联系人不超过 30 字", groups = {AddGroup.class, EditGroup.class})
    private String contactName;

    @Pattern(regexp = "^$|^1\\d{10}$", message = "联系电话须为 11 位手机号", groups = {AddGroup.class, EditGroup.class})
    private String contactPhone;

    /** 附件 ossId 列表 */
    private List<Long> attachmentOssIds;

    /** true=仅存草稿（DRAFT）；false/空=录入即进入待认领（UNCLAIMED） */
    private Boolean saveAsDraft;
}
