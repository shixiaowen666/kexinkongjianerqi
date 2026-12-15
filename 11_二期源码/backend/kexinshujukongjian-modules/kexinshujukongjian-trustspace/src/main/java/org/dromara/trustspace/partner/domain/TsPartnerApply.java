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
 * 生态伙伴入驻申请 ts_partner_apply
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_partner_apply")
public class TsPartnerApply extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long applyId;
    private String applyNo;
    private Long spaceId;
    private Long subjectId;
    private String subjectName;
    private String creditCode;
    private String subjectType;
    private String applyRole;
    private String openedRoles;
    private String industryCodes;
    private BigDecimal registerCapital;
    private Date establishDate;
    private String legalPerson;
    private String contactName;
    private String contactPhone;
    private String contactEmail;
    private String registerAddress;
    private String businessScope;
    private String capabilityDesc;
    private String joinChannel;
    private Long recommenderId;
    private String recommenderName;
    private Long recommendDeptId;
    private String joinDesc;
    private String auditStatus;
    private Long auditUserId;
    private String auditUserName;
    private Date auditTime;
    private String rejectReason;
    private Long partnerId;
    private Date applyTime;
    private Long applyUserId;
    @TableLogic
    private String delFlag;
}
