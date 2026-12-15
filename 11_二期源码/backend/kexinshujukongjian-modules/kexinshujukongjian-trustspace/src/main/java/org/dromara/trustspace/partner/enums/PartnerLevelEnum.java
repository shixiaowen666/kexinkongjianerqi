package org.dromara.trustspace.partner.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 伙伴分级（ts_partner.partner_level，字典 ts_partner_level）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum PartnerLevelEnum {
    STRATEGIC("STRATEGIC", "战略"),
    CORE("CORE", "核心"),
    NORMAL("NORMAL", "普通");

    private final String code;
    private final String label;

    public static boolean isValid(String code) {
        return Arrays.stream(values()).anyMatch(e -> e.code.equals(code));
    }
}
