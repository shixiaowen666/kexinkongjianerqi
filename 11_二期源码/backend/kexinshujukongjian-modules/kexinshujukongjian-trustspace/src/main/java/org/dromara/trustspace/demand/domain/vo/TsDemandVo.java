package org.dromara.trustspace.demand.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.common.domain.AttachmentVo;
import org.dromara.trustspace.demand.domain.TsDemand;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

/**
 * 需求视图（列表 / 详情共用；列表手机号脱敏，详情附跟进 / 认领 / 最近匹配 / 附件）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsDemand.class)
public class TsDemandVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long demandId;
    private String demandNo;
    private Long spaceId;
    private String demandSource;
    private Long phase1Id;
    private String demandName;
    private String proposerType;
    private Long proposerId;
    private String proposerName;
    private String industryCode;
    private String industryName;
    private String demandType;
    private String urgency;
    private BigDecimal expectedValue;
    private BigDecimal budgetMin;
    private BigDecimal budgetMax;
    private String description;
    private LocalDate expectedDate;
    private Long ownerDeptId;
    private String ownerDeptName;
    private String marketFlag;
    private String demandStatus;
    private Long claimDeptId;
    private String claimDeptName;
    private Long claimUserId;
    private String claimUserName;
    private Date claimTime;
    private Integer followCount;
    private Date lastFollowTime;
    private Long clueId;
    private String clueNo;
    private String tags;
    private String contactName;
    /** 脱敏手机号；明文经 /{id}/contact 留痕获取 */
    private String contactPhone;
    private Long publishUserId;
    private Date publishTime;
    private String closeReason;
    private Long createBy;
    private String createByName;
    private Date createTime;
    private Date updateTime;

    /** 需求超市上架状态（AUDITING / ON / OFF / EXPIRED，未发布为空） */
    private String shelfStatus;
    private Long shelfId;
    private String shelfAuditStatus;
    private String shelfAuditRemark;

    /** 当前登录人可执行的动作 */
    private Boolean canEdit;
    private Boolean canClaim;
    private Boolean canRelease;
    private Boolean canFollow;
    private Boolean canPublish;
    private Boolean canWithdrawPublish;
    private Boolean canClose;
    private Boolean canToClue;

    /** 详情附加 */
    private List<TsDemandFollowVo> follows;
    private List<TsDemandClaimVo> claims;
    /** 关联方案（W3 方案库「引用方案到需求」写入 ts_solution_ref，按引用时间倒序；仅详情返回） */
    private List<TsDemandRefSolutionVo> refSolutions;
    private TsMatchLogVo lastMatch;
    private List<AttachmentVo> attachments;
}
