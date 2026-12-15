package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 行业（固定 7 类，顺序即门户 / 模板展示顺序）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum IndustryEnum {

    FIN("FIN", "金融", "#2F54EB", "金融,风控,征信"),
    CUL("CUL", "文旅", "#13C2C2", "文旅,客流,票务"),
    MED("MED", "医疗健康", "#52C41A", "医疗,健康,科研"),
    IND("IND", "工业能源", "#FA8C16", "工业,能源,双碳"),
    GEO("GEO", "地理时空", "#722ED1", "地理,测绘,遥感"),
    MET("MET", "气象", "#1890FF", "气象,预报,灾害"),
    LOG("LOG", "物流运输", "#EB2F96", "物流,运输,仓储");

    private final String code;
    private final String label;
    private final String defaultColor;
    private final String tags;

    public static IndustryEnum of(String code) {
        return Arrays.stream(values()).filter(e -> e.code.equalsIgnoreCase(code)).findFirst().orElse(null);
    }

    public static String labelOf(String code) {
        IndustryEnum e = of(code);
        return e == null ? code : e.label;
    }

    public static boolean isValid(String code) {
        return of(code) != null;
    }
}
