package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 场景解决方案发布状态（字典 ts_solution_status）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum SolutionStatusEnum {
    DRAFT("DRAFT", "草稿"),
    PUBLISHED("PUBLISHED", "已发布"),
    OFFLINE("OFFLINE", "已下架");

    private final String code;
    private final String label;
}
