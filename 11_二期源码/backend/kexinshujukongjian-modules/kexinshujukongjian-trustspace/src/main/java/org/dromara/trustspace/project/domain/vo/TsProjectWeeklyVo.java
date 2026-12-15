package org.dromara.trustspace.project.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.project.domain.TsProjectWeekly;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * TsProjectWeekly 视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsProjectWeekly.class)
public class TsProjectWeeklyVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long weeklyId;
    private Long projectId;
    private String yearWeek;
    private Integer progress;
    private String doneContent;
    private String nextPlan;
    private String riskIssue;
    private Long reportUserId;
    private String reportUserName;
    private Date reportTime;
}
