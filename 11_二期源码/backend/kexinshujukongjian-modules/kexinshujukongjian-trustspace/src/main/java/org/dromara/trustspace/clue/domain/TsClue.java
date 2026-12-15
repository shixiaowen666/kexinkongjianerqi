package org.dromara.trustspace.clue.domain;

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
 * 线索 ts_clue
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_clue")
public class TsClue extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long clueId;
    private String clueNo;
    private String clueName;
    private String customerName;
    private String clueSource;
    private Long referrerPartnerId;
    private String referrerPartnerName;
    private String industryCode;
    private String contactName;
    private String contactTitle;
    private String contactPhone;
    private String intention;
    private BigDecimal budget;
    private Date expectedDealDate;
    private Long ownerUserId;
    private String ownerName;
    private Long ownerDeptId;
    private String clueLevel;
    private String clueStatus;
    private Integer followCount;
    private Date lastFollowTime;
    private Date nextFollowTime;
    private Long demandId;
    private Long opportunityId;
    private String invalidReason;
    @TableLogic
    private String delFlag;
}
