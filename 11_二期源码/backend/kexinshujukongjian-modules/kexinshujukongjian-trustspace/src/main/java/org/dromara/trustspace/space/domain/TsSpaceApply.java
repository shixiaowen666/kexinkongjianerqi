package org.dromara.trustspace.space.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 子空间创建申请 ts_space_apply
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_space_apply")
public class TsSpaceApply extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long applyId;
    private String applyNo;
    private Long spaceId;
    private String spaceName;
    private String spaceCode;
    private String industryCode;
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
    @TableLogic
    private String delFlag;
}
