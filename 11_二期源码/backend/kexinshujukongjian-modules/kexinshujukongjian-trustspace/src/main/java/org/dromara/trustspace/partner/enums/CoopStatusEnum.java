package org.dromara.trustspace.partner.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 伙伴合作状态（ts_partner.coop_status，字典 ts_coop_status；影响任务受理资格）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum CoopStatusEnum {
    ACTIVE("ACTIVE", "合作中"),
    PAUSED("PAUSED", "暂停"),
    TERMINATED("TERMINATED", "终止");

    private final String code;
    private final String label;

    public static boolean isValid(String code) {
        return Arrays.stream(values()).anyMatch(e -> e.code.equals(code));
    }
}
