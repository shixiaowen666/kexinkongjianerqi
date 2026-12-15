package org.dromara.trustspace.message.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 消息目标类型（ts_message.target_type）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum MsgTargetTypeEnum {
    USER("USER", "指定用户"),
    ROLE("ROLE", "角色"),
    SPACE("SPACE", "全空间"),
    ALL("ALL", "全员");

    private final String code;
    private final String label;

    public static boolean isValid(String code) {
        return Arrays.stream(values()).anyMatch(e -> e.code.equals(code));
    }
}
