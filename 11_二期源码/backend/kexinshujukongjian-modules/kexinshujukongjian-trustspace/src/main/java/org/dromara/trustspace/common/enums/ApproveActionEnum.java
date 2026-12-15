package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 审批流转动作（ts_approve_log.action）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum ApproveActionEnum {
    SUBMIT("SUBMIT", "提交申请"),
    APPROVE("APPROVE", "审核通过"),
    REJECT("REJECT", "审核驳回"),
    WITHDRAW("WITHDRAW", "撤回申请"),
    OPEN_PORTAL("OPEN_PORTAL", "开通门户"),
    OPEN_CENTER("OPEN_CENTER", "开通运营中心"),
    OFFLINE("OFFLINE", "下架"),
    SAVE_DRAFT("SAVE_DRAFT", "保存草稿");

    private final String code;
    private final String label;
}
