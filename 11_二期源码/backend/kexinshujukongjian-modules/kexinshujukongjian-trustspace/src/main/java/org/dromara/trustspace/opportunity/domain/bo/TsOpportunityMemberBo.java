package org.dromara.trustspace.opportunity.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 商机协同人设置入参（全量覆盖 ASSIST，≤5）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsOpportunityMemberBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "商机 ID 不能为空")
    private Long opportunityId;

    @NotNull(message = "协同人列表不能为空")
    @Size(max = 5, message = "协同人不超过 5 人")
    private List<Long> memberUserIds;
}
