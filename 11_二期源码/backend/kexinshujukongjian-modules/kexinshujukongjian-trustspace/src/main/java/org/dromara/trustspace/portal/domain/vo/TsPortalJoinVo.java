package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;
import org.dromara.trustspace.common.domain.ApproveLogVo;
import org.dromara.trustspace.common.domain.AttachmentVo;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 入驻申请（门户侧回显：本人提交记录 / 提交结果）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalJoinVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long applyId;
    private String applyNo;
    private Long spaceId;
    private String spaceName;
    private String subjectName;
    /** 已脱敏 */
    private String creditCode;
    private String subjectType;
    private String applyRole;
    private String industryCodes;
    private String legalPerson;
    private String contactName;
    private String contactPhone;
    private String contactEmail;
    private String auditStatus;
    private String rejectReason;
    private Date auditTime;
    private Date applyTime;
    private List<AttachmentVo> qualifications;
    private List<ApproveLogVo> logs;
}
