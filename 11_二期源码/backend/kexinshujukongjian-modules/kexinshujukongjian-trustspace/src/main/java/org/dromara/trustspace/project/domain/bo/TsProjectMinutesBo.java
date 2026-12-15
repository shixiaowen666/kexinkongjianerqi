package org.dromara.trustspace.project.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 沟通纪要入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectMinutesBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "项目 ID 不能为空")
    private Long projectId;

    @NotBlank(message = "纪要标题不能为空")
    @Size(max = 100, message = "纪要标题不超过 100 字")
    private String title;

    @NotBlank(message = "纪要内容不能为空")
    @Size(max = 2000, message = "纪要内容不超过 2000 字")
    private String content;

    @Size(max = 300, message = "参会人不超过 300 字")
    private String attendees;

    @NotNull(message = "会议时间不能为空")
    private Date meetingTime;
}
