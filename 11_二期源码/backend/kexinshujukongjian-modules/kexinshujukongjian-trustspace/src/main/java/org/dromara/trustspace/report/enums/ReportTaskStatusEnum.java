package org.dromara.trustspace.report.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 报告任务状态（字典 ts_report_task_status）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum ReportTaskStatusEnum {

    QUEUED("QUEUED", "排队中"),
    RUNNING("RUNNING", "生成中"),
    SUCCESS("SUCCESS", "成功"),
    FAILED("FAILED", "失败");

    private final String code;
    private final String label;
}
