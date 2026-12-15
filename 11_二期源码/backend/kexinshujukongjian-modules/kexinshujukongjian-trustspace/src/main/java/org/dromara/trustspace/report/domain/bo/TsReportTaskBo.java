package org.dromara.trustspace.report.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 创建报告任务入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsReportTaskBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotBlank(message = "报告模板不能为空")
    private String templateCode;
    /** DAILY yyyy-MM-dd / WEEKLY yyyy-Www / MONTHLY yyyy-MM / QUARTERLY yyyy-Qn / TOPIC yyyyMMdd-yyyyMMdd */
    @NotBlank(message = "统计周期不能为空")
    @Size(max = 20, message = "统计周期格式不正确")
    private String periodValue;
    /** ALL 全部空间 / SPACE 指定空间 */
    @NotBlank(message = "空间范围不能为空")
    private String spaceScope;
    private Long spaceId;
    @NotEmpty(message = "请至少勾选一个章节")
    private List<String> sections;
    private String exportFormat;
    @Size(max = 100, message = "报告标题不超过 100 字")
    private String reportTitle;
    private List<Long> notifyUserIds;
}
