package org.dromara.trustspace.space.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.common.domain.ApproveLogVo;
import org.dromara.trustspace.common.domain.AttachmentVo;
import org.dromara.trustspace.space.domain.TsSpaceApply;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 子空间创建申请视图对象
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSpaceApply.class)
public class TsSpaceApplyVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long applyId;
    private String applyNo;
    private Long spaceId;
    private String spaceName;
    private String spaceCode;
    private String industryCode;
    private String industryName;
    private String templateCode;
    private String operatorSubject;
    private Long ownerUserId;
    private String ownerName;
    private String ownerPhone;
    private Date plannedOpenDate;
    private String positioning;
    private String intro;
    private String portalTitle;
    private String themeColor;
    private String applyStatus;
    private Integer currentStep;
    private Long auditUserId;
    private String auditUserName;
    private Date auditTime;
    private String auditRemark;
    private Date submitTime;
    private Long createBy;
    private String createByName;
    private Date createTime;
    private Date updateTime;
    /** 运营方案附件 */
    private List<AttachmentVo> attachments;
    /** 流程节点 / 审核意见 */
    private List<ApproveLogVo> logs;
    /** 当前登录人是否可撤回 / 可编辑 */
    private Boolean canWithdraw;
    private Boolean canEdit;
}
