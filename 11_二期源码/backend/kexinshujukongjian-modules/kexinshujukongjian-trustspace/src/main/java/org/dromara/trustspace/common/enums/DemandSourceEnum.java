package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 需求来源（需求域；与 05_dict 的 ts_* 字典一致。暂放 demand 包内，待架构师评审后可上收至 common/enums）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum DemandSourceEnum {
    PORTAL("PORTAL", "门户发布"),
    STAFF("STAFF", "业务员录入"),
    PHASE1("PHASE1", "一期同步");

    private final String code;
    private final String label;

    public static DemandSourceEnum of(String code) {
        return Arrays.stream(values()).filter(e -> e.code.equalsIgnoreCase(code)).findFirst().orElse(null);
    }

    public static boolean isValid(String code) {
        return of(code) != null;
    }

    public static String labelOf(String code) {
        DemandSourceEnum e = of(code);
        return e == null ? code : e.label;
    }
}
