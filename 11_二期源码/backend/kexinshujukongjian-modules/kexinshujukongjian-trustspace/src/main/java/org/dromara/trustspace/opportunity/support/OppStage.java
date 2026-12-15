package org.dromara.trustspace.opportunity.support;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 商机阶段（与字典 ts_opp_stage 一致；默认赢率为 PRD 约定值，可在推进时覆盖）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum OppStage {
    CONTACT("CONTACT", "初步接触", 20, 1),
    CONFIRM("CONFIRM", "需求确认", 40, 2),
    QUOTE("QUOTE", "方案报价", 60, 3),
    NEGOTIATE("NEGOTIATE", "商务谈判", 80, 4),
    WON("WON", "赢单", 100, 5),
    LOST("LOST", "输单", 0, 5);

    private final String code;
    private final String label;
    private final int defaultWinRate;
    private final int order;

    public static OppStage of(String code) {
        return Arrays.stream(values()).filter(s -> s.code.equalsIgnoreCase(code)).findFirst().orElse(null);
    }

    public static String labelOf(String code) {
        OppStage s = of(code);
        return s == null ? code : s.label;
    }

    /** 是否终态（赢单 / 输单） */
    public boolean isFinal() {
        return this == WON || this == LOST;
    }

    /** 是否为可通过 stage 接口到达的中间阶段 */
    public boolean isOpen() {
        return !isFinal();
    }
}
