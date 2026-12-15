package org.dromara.trustspace.message.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 消息类型（ts_message.msg_type，字典 ts_msg_type）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum MsgTypeEnum {
    AUDIT_RESULT("AUDIT_RESULT", "审核结果"),
    TASK_REMIND("TASK_REMIND", "任务提醒"),
    DEMAND_MATCH("DEMAND_MATCH", "需求匹配"),
    NOTICE("NOTICE", "系统公告"),
    PLATFORM("PLATFORM", "平台通知");

    private final String code;
    private final String label;

    public static boolean isValid(String code) {
        return Arrays.stream(values()).anyMatch(e -> e.code.equals(code));
    }
}
