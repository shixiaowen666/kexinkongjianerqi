package org.dromara.trustspace.partner.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 资质状态（ts_partner_qualification.status / ts_partner.qual_status，字典 ts_qual_status）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum QualStatusEnum {
    VALID("VALID", "正常"),
    EXPIRING("EXPIRING", "即将到期"),
    EXPIRED("EXPIRED", "已过期");

    private final String code;
    private final String label;

    /** 到期预警天数 */
    public static final int EXPIRING_DAYS = 30;
}
