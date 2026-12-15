package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 子空间状态
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum SpaceStatusEnum {
    DRAFT("DRAFT", "草稿"),
    PENDING("PENDING", "待审批"),
    EFFECTIVE("EFFECTIVE", "已生效"),
    DISABLED("DISABLED", "已停用");

    private final String code;
    private final String label;
}
