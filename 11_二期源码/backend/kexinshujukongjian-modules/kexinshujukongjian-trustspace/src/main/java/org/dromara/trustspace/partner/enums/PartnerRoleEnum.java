package org.dromara.trustspace.partner.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Arrays;

/**
 * 伙伴身份（apply_role / roles，字典 ts_partner_role）；SELLER→RuoYi 角色 15，SERVICE_PROVIDER→16
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum PartnerRoleEnum {
    SELLER("SELLER", "卖方", 15L),
    SERVICE_PROVIDER("SERVICE_PROVIDER", "服务商", 16L),
    BUYER("BUYER", "买方", null);

    private final String code;
    private final String label;
    /** 对应 RuoYi sys_role.role_id（买方无运营端角色） */
    private final Long sysRoleId;

    public static PartnerRoleEnum of(String code) {
        return Arrays.stream(values()).filter(e -> e.code.equals(code)).findFirst().orElse(null);
    }

    public static boolean isValid(String code) {
        return of(code) != null;
    }
}
