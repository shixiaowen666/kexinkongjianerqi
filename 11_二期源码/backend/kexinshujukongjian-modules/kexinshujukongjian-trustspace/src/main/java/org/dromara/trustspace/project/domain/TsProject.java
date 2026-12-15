package org.dromara.trustspace.project.domain;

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
 * 项目 ts_project
 * <p>
 * 生态工作台统计依赖列：owner_user_id / owner_dept_id / project_status，语义不得更改。
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_project")
public class TsProject extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long projectId;
    private String projectNo;
    private String projectName;
    private Long opportunityId;
    private Long orderId;
    private String orderNo;
    private String customerName;
    private BigDecimal signAmount;
    private Long ownerUserId;
    private String ownerName;
    private Long ownerDeptId;
    private Date planStartDate;
    private Date planEndDate;
    private Date actualEndDate;
    private String deliveryContent;
    private String projectStatus;
    private Integer progress;
    private String riskFlag;
    private String riskDesc;
    private Integer milestoneTotal;
    private Integer milestoneDone;
    private String acceptanceStatus;
    private String closeDesc;
    private Date closeTime;
    @TableLogic
    private String delFlag;
}
