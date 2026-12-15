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
 * 子空间 ts_space
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_space")
public class TsSpace extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long spaceId;
    private String spaceName;
    private String spaceCode;
    private String industryCode;
    private String templateCode;
    private String portalUrl;
    private Long ownerUserId;
    private String ownerName;
    private String ownerPhone;
    private String operatorSubject;
    private String intro;
    private String positioning;
    private String mainSources;
    private String themeColor;
    private String status;
    private String approveStatus;
    private String approveRemark;
    private String progressPortal;
    private String progressCenter;
    private String progressShelf;
    private Date effectiveTime;
    private Date disableTime;
    private Integer sortNo;
    @TableLogic
    private String delFlag;
    private String remark;
}
