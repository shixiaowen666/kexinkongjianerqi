package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 审批状态（空间）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum ApproveStatusEnum {
    UNSUBMITTED("UNSUBMITTED", "未提交"),
    APPROVING("APPROVING", "审批中"),
    APPROVED("APPROVED", "通过"),
    REJECTED("REJECTED", "驳回");

    private final String code;
    private final String label;
}
