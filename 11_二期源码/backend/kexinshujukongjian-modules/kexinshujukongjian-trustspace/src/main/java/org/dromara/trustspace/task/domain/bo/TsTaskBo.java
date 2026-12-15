package org.dromara.trustspace.task.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Data;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.task.domain.TsTask;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 创建任务入参（创建即分派：至少 1 个受理人）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsTask.class, reverseConvertGenerate = false)
public class TsTaskBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 为空取 X-Space-Id */
    private Long spaceId;

    @Xss(message = "任务标题不能包含脚本字符")
    @NotBlank(message = "任务标题不能为空")
    @Size(max = 60, message = "任务标题不超过 60 字")
    private String title;

    /** MATERIAL / DEMAND / PRODUCT / RECTIFY / OTHER */
    @NotBlank(message = "任务类型不能为空")
    private String taskType;

    /** PARTNER / PRODUCT / DEMAND / OPPORTUNITY */
    @Size(max = 20)
    private String refType;
    private Long refId;
    @Size(max = 200, message = "关联对象名称不超过 200 字")
    private String refName;

    @NotBlank(message = "任务说明不能为空")
    @Size(max = 1000, message = "任务说明不超过 1000 字")
    private String description;

    /** HIGH / MEDIUM / LOW */
    @NotBlank(message = "优先级不能为空")
    private String priority;

    @NotNull(message = "截止时间不能为空")
    @Future(message = "截止时间须晚于当前时间")
    private Date deadline;

    @Valid
    @NotEmpty(message = "至少指定 1 个受理人")
    private List<TsTaskReceiverBo> receivers;

    /** 任务附件 ossId */
    private List<Long> attachmentOssIds;
}
