package org.dromara.trustspace.demand.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;

/**
 * 需求 ts_demand（需求库 / 需求超市 / 门户需求 统一）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_demand")
public class TsDemand extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long demandId;
    /** XQ+yyyyMMdd+6 位 */
    private String demandNo;
    private Long spaceId;
    /** PORTAL / STAFF / PHASE1 */
    private String demandSource;
    private Long phase1Id;
    private String demandName;
    /** PARTNER / CUSTOMER */
    private String proposerType;
    private Long proposerId;
    private String proposerName;
    private String industryCode;
    /** PURCHASE / PROCESS / CONSULT / INTEGRATE / OTHER */
    private String demandType;
    /** URGENT / HIGH / MEDIUM / LOW */
    private String urgency;
    private BigDecimal expectedValue;
    private BigDecimal budgetMin;
    private BigDecimal budgetMax;
    private String description;
    private LocalDate expectedDate;
    private Long ownerDeptId;
    private String ownerDeptName;
    /** 0 否 / 1 是（已发布到需求超市） */
    private String marketFlag;
    /** DRAFT / UNCLAIMED / FOLLOWING / CLOSED */
    private String demandStatus;
    private Long claimDeptId;
    private String claimDeptName;
    private Long claimUserId;
    private String claimUserName;
    private Date claimTime;
    private Integer followCount;
    private Date lastFollowTime;
    private Long clueId;
    /** 逗号分隔标签 */
    private String tags;
    private String contactName;
    private String contactPhone;
    private Long publishUserId;
    private Date publishTime;
    private String closeReason;
    @TableLogic
    private String delFlag;
}
