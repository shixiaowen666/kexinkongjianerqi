package org.dromara.trustspace.partner.domain;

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
 * 生态伙伴档案 ts_partner
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_partner")
public class TsPartner extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long partnerId;
    private String partnerNo;
    private Long spaceId;
    private Long subjectId;
    private String partnerName;
    private String displayName;
    private String creditCode;
    private String subjectType;
    private String roles;
    private String industryCodes;
    private String capabilityTags;
    private String partnerLevel;
    private String coopStatus;
    private Date coopStartDate;
    private Date lastCoopTime;
    private Long managerUserId;
    private String managerName;
    private String legalPerson;
    private String contactName;
    private String contactPhone;
    private String contactEmail;
    private String registerAddress;
    private String regionCity;
    private BigDecimal registerCapital;
    private Date establishDate;
    private String businessScope;
    private String capabilityDesc;
    private String intro;
    private Long logoOssId;
    private BigDecimal ratingScore;
    private String qualStatus;
    private Date qualExpireDate;
    private Long accountUserId;
    @TableLogic
    private String delFlag;
    private String remark;
}
