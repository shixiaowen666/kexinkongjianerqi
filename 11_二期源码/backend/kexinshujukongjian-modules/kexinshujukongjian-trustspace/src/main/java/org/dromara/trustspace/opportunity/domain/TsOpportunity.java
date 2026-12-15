package org.dromara.trustspace.opportunity.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 商机 ts_opportunity
 * <p>
 * 生态工作台统计依赖列：owner_user_id / owner_dept_id / stage / sign_date / sign_amount / expected_amount，语义不得更改。
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_opportunity")
public class TsOpportunity extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long opportunityId;
    private String opportunityNo;
    private String opportunityName;
    private Long clueId;
    private Long demandId;
    private String customerName;
    private String industryCode;
    private String stage;
    private Integer winRate;
    private BigDecimal expectedAmount;
    private BigDecimal weightedAmount;
    private Date expectedSignDate;
    private String competitors;
    private String decisionMaker;
    private String decisionTitle;
    private String productIds;
    private Long ownerUserId;
    private String ownerName;
    private Long ownerDeptId;
    private String orderNo;
    private Long orderId;
    private String loseReason;
    private String loseDesc;
    private BigDecimal signAmount;
    private Date signDate;
    private Date lastPushTime;
    @TableLogic
    private String delFlag;
}
