package org.dromara.trustspace.project.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 项目周报 ts_project_weekly（project_id + year_week 唯一，可覆盖）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_project_weekly")
public class TsProjectWeekly implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long weeklyId;
    private Long projectId;
    /** yyyyWww，如 2026W50 */
    private String yearWeek;
    private Integer progress;
    private String doneContent;
    private String nextPlan;
    private String riskIssue;
    private Long reportUserId;
    private String reportUserName;
    private Date reportTime;
}
