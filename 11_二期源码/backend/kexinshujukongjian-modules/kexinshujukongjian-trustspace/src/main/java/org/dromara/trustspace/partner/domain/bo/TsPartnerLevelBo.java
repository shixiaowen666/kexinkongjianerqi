package org.dromara.trustspace.partner.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 伙伴分级调整入参（写 ts_partner_level_log）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPartnerLevelBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 由路径变量 /{partnerId} 注入，服务层校验 */
    private Long partnerId;

    /** STRATEGIC / CORE / NORMAL */
    @NotBlank(message = "目标分级不能为空")
    private String toLevel;

    @NotBlank(message = "调整原因不能为空")
    @Size(max = 500, message = "调整原因不超过 500 字")
    private String reason;
}
