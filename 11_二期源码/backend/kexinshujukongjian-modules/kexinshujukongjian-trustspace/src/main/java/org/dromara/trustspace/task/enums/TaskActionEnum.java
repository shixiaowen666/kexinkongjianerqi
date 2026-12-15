package org.dromara.trustspace.task.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 任务流转动作（ts_task_log.action）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum TaskActionEnum {
    CREATE("CREATE", "创建"),
    ASSIGN("ASSIGN", "分派"),
    TRANSFER("TRANSFER", "转交"),
    ACCEPT("ACCEPT", "受理"),
    UPLOAD("UPLOAD", "上传交付物"),
    SUBMIT("SUBMIT", "提交验收"),
    ACCEPTANCE_PASS("ACCEPTANCE_PASS", "验收通过"),
    ACCEPTANCE_REJECT("ACCEPTANCE_REJECT", "验收驳回");

    private final String code;
    private final String label;
}
