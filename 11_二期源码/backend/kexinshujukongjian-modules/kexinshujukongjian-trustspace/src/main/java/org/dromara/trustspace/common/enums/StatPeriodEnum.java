package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 统计周期（今日 / 近 7 天 / 近 30 天 / 近 90 天 / 本周 / 本月 / 本季 / 本年 / 自定义）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 * 修改：2026-12-12 架构师按 W6 原型复核（docs/09 W6-R2-1）只增不改加 THIS_WEEK / THIS_MONTH / THIS_QUARTER（days=-2/-3/-4 表示自然周期，由 PeriodRange 解析）
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum StatPeriodEnum {
    TODAY("TODAY", 1),
    D7("7D", 7),
    D30("30D", 30),
    D90("90D", 90),
    THIS_WEEK("THIS_WEEK", -2),
    THIS_MONTH("THIS_MONTH", -3),
    THIS_QUARTER("THIS_QUARTER", -4),
    YEAR("YEAR", -1),
    CUSTOM("CUSTOM", 0);

    private final String code;
    /** 天数：-1 本年、-2 本周、-3 本月、-4 本季、0 自定义 */
    private final int days;

    public static StatPeriodEnum of(String code) {
        for (StatPeriodEnum e : values()) {
            if (e.code.equalsIgnoreCase(code)) {
                return e;
            }
        }
        return D7;
    }
}
