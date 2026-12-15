package org.dromara.trustspace.project.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 交付物入参（同 title 再次提交即新版本；ossId 走 AttachmentService 登记）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectDeliverableBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "项目 ID 不能为空")
    private Long projectId;

    /** DELIVERABLE 交付物 / ACCEPTANCE 验收单 / CLOSE 结项报告（空 = DELIVERABLE） */
    private String deliverableType;

    @NotBlank(message = "交付物标题不能为空")
    @Size(max = 100, message = "标题不超过 100 字")
    private String title;

    /** 文件 ossId（可空：仅登记说明） */
    private Long ossId;

    @Size(max = 500, message = "说明不超过 500 字")
    private String description;
}
