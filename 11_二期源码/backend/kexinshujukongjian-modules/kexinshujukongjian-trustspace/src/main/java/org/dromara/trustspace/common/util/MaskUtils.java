package org.dromara.trustspace.common.util;

import org.dromara.common.core.utils.StringUtils;

/**
 * 脱敏工具（手机号 / 信用代码 / 邮箱 / 姓名）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public final class MaskUtils {

    private MaskUtils() {
    }

    /** 手机号 138****1234 */
    public static String phone(String phone) {
        if (StringUtils.isBlank(phone) || phone.length() < 7) {
            return phone;
        }
        return phone.substring(0, 3) + "****" + phone.substring(phone.length() - 4);
    }

    /** 统一社会信用代码 9114********3CUC */
    public static String creditCode(String code) {
        if (StringUtils.isBlank(code) || code.length() < 8) {
            return code;
        }
        return code.substring(0, 4) + "********" + code.substring(code.length() - 4);
    }

    /** 邮箱 a***@xx.com */
    public static String email(String email) {
        if (StringUtils.isBlank(email) || !email.contains("@")) {
            return email;
        }
        int at = email.indexOf('@');
        String name = email.substring(0, at);
        return (name.isEmpty() ? "" : name.charAt(0)) + "***" + email.substring(at);
    }

    /** 姓名 张* / 欧阳** */
    public static String name(String name) {
        if (StringUtils.isBlank(name) || name.length() < 2) {
            return name;
        }
        return name.charAt(0) + "*".repeat(name.length() - 1);
    }
}
