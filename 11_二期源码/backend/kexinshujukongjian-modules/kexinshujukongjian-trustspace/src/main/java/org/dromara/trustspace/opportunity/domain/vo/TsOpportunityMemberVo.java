package org.dromara.trustspace.opportunity.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.opportunity.domain.TsOpportunityMember;

import java.io.Serial;
import java.io.Serializable;

/**
 * 商机协同人视图对象
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsOpportunityMember.class)
public class TsOpportunityMemberVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long opportunityId;
    private Long userId;
    private String userName;
    private String memberRole;
}
