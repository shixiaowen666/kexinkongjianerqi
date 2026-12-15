package org.dromara.trustspace.partner.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.common.domain.ApproveLogVo;
import org.dromara.trustspace.common.domain.AttachmentVo;
import org.dromara.trustspace.partner.domain.TsPartnerApply;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 入驻申请视图对象（列表脱敏：手机号 / 信用代码；详情含资质 / 附件 / 流转日志）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartnerApply.class)
public class TsPartnerApplyVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long applyId;
    private String applyNo;
    private Long spaceId;
    private String spaceName;
    private Long subjectId;
    private String subjectName;
    private String creditCode;
    private String subjectType;
    private String applyRole;
    private String openedRoles;
    private String industryCodes;
    private String industryNames;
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
    private String partnerNo;
    private Date applyTime;
    private Long applyUserId;
    private Long createBy;
    private String createByName;
    private Date createTime;
    private Date updateTime;
    /** 资质数量（列表） */
    private Integer qualCount;
    /** 资质列表（详情） */
    private List<TsPartnerQualificationVo> qualifications;
    /** 其他附件（详情） */
    private List<AttachmentVo> attachments;
    /** 流转记录（详情） */
    private List<ApproveLogVo> logs;
    /** 当前登录人是否可编辑（代填人本人且 UNSUBMITTED / REJECTED） */
    private Boolean canEdit;
}
