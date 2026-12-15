package org.dromara.trustspace.partner.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 入驻申请审核状态（ts_partner_apply.audit_status，字典 ts_partner_audit_status）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum PartnerAuditStatusEnum {
    UNSUBMITTED("UNSUBMITTED", "待提交"),
    PENDING("PENDING", "审核中"),
    APPROVED("APPROVED", "已通过"),
    REJECTED("REJECTED", "已驳回");

    private final String code;
    private final String label;
}
