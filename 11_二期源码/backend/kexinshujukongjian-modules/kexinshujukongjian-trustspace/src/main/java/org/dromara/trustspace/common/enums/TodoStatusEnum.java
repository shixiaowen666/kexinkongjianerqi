package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 待办状态
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum TodoStatusEnum {
    PENDING("PENDING", "待办"),
    DONE("DONE", "已办"),
    CANCELED("CANCELED", "已取消");

    private final String code;
    private final String label;
}
