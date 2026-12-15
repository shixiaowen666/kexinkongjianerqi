package org.dromara.trustspace.partner.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 伙伴联系方式明文（「查看完整」专用，调用即留痕 ts_sensitive_view_log）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPartnerContactVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long partnerId;
    private String creditCode;
    private String legalPerson;
    private String contactName;
    private String contactPhone;
    private String contactEmail;
}
