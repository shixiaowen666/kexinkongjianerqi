package org.dromara.trustspace.project.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 项目里程碑 ts_project_milestone（≤10）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_project_milestone")
public class TsProjectMilestone implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long milestoneId;
    private Long projectId;
    private String milestoneName;
    private Date planDate;
    private Long ownerUserId;
    private String ownerName;
    private String doneFlag;
    private Date doneDate;
    private Integer sortNo;
}
