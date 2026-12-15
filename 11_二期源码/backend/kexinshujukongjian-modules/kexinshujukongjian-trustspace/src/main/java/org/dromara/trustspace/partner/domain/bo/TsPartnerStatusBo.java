package org.dromara.trustspace.partner.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 伙伴合作状态流转入参（ACTIVE / PAUSED / TERMINATED，写 ts_partner_coop_log STATUS）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPartnerStatusBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 由路径变量 /{partnerId} 注入，服务层校验 */
    private Long partnerId;

    @NotBlank(message = "目标状态不能为空")
    private String coopStatus;

    @NotBlank(message = "变更原因不能为空")
    @Size(max = 500, message = "变更原因不超过 500 字")
    private String reason;
}
