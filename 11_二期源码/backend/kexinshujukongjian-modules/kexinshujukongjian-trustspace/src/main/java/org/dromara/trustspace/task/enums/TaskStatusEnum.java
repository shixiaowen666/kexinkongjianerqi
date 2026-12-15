package org.dromara.trustspace.task.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 任务状态（ts_task.task_status，字典 ts_task_status）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum TaskStatusEnum {
    PENDING_ACCEPT("PENDING_ACCEPT", "待受理"),
    IN_PROGRESS("IN_PROGRESS", "进行中"),
    PENDING_ACCEPTANCE("PENDING_ACCEPTANCE", "待验收"),
    DONE("DONE", "已完成"),
    REJECTED("REJECTED", "已驳回"),
    OVERDUE("OVERDUE", "已逾期");

    private final String code;
    private final String label;
}
