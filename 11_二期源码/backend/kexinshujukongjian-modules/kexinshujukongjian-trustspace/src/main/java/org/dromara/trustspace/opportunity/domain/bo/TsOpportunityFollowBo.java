package org.dromara.trustspace.opportunity.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 商机跟进入参（不改阶段，仅记录到阶段历史 + 刷新 last_push_time）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsOpportunityFollowBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "商机 ID 不能为空")
    private Long opportunityId;

    @NotBlank(message = "跟进内容不能为空")
    @Size(max = 500, message = "跟进内容不超过 500 字")
    private String content;
}
