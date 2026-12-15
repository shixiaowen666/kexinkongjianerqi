package org.dromara.trustspace.project.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.*;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.project.domain.TsProject;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 项目新建 / 编辑入参（新建须关联一期订单；编辑不改订单 / 金额以外字段可改）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsProject.class, reverseConvertGenerate = false)
public class TsProjectBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "项目 ID 不能为空", groups = EditGroup.class)
    private Long projectId;

    @Xss(message = "项目名称不能包含脚本字符")
    @NotBlank(message = "项目名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 60, message = "项目名称 2–60 字", groups = {AddGroup.class, EditGroup.class})
    private String projectName;

    private Long opportunityId;

    @NotBlank(message = "新建项目须关联一期订单", groups = AddGroup.class)
    @Size(max = 40, message = "订单号不合法")
    private String orderNo;

    @Xss(message = "客户名称不能包含脚本字符")
    @NotBlank(message = "客户名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 100, message = "客户名称不超过 100 字")
    private String customerName;

    @DecimalMin(value = "0.01", message = "签约金额须大于 0")
    private BigDecimal signAmount;

    /** 负责人：为空默认本人 */
    private Long ownerUserId;

    @NotNull(message = "计划开始日期不能为空", groups = {AddGroup.class, EditGroup.class})
    private Date planStartDate;

    @NotNull(message = "计划结束日期不能为空", groups = {AddGroup.class, EditGroup.class})
    private Date planEndDate;

    @NotBlank(message = "交付内容不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 2000, message = "交付内容不超过 2000 字")
    private String deliveryContent;

    /** 项目成员（≤20，不含负责人） */
    @Size(max = 20, message = "项目成员不超过 20 人")
    private List<Long> memberUserIds;
}
