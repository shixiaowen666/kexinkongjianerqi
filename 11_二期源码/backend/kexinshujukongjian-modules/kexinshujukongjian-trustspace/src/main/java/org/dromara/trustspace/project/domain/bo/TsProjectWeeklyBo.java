package org.dromara.trustspace.project.domain.bo;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 周报填报入参（同项目同周 upsert 覆盖；yearWeek 为空取本周）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectWeeklyBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "项目 ID 不能为空")
    private Long projectId;

    @Pattern(regexp = "^\\d{4}W\\d{2}$", message = "年周格式须为 yyyyWww，如 2026W50")
    private String yearWeek;

    @NotNull(message = "进度不能为空")
    @Min(value = 0, message = "进度 0–100") @Max(value = 100, message = "进度 0–100")
    private Integer progress;

    @NotBlank(message = "本周完成不能为空")
    @Size(max = 1000, message = "本周完成不超过 1000 字")
    private String doneContent;

    @Size(max = 1000, message = "下周计划不超过 1000 字")
    private String nextPlan;

    @Size(max = 500, message = "风险问题不超过 500 字")
    private String riskIssue;
}
