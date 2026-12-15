package org.dromara.trustspace.project.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 里程碑新增 / 编辑入参（milestoneId 为空即新增；≤10 个）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectMilestoneBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long milestoneId;

    @NotNull(message = "项目 ID 不能为空")
    private Long projectId;

    @NotBlank(message = "里程碑名称不能为空")
    @Size(max = 60, message = "里程碑名称不超过 60 字")
    private String milestoneName;

    @NotNull(message = "计划日期不能为空")
    private Date planDate;

    private Long ownerUserId;

    /** 完成标记：'1' 完成 / '0' 未完成（空 = 不变） */
    private String doneFlag;

    private Integer sortNo;
}
