package org.dromara.trustspace.opportunity.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 商机协同人 ts_opportunity_member（≤5）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_opportunity_member")
public class TsOpportunityMember implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long id;
    private Long opportunityId;
    private Long userId;
    private String userName;
    /** OWNER 负责人 / ASSIST 协同人 */
    private String memberRole;
}
