package org.dromara.trustspace.project.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.project.domain.TsProjectMilestone;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * TsProjectMilestone 视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsProjectMilestone.class)
public class TsProjectMilestoneVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long milestoneId;
    private Long projectId;
    private String milestoneName;
    private Date planDate;
    private Long ownerUserId;
    private String ownerName;
    private String doneFlag;
    private Date doneDate;
    private Integer sortNo;
    private /** 未完成且已过计划日 */ Boolean overdue;
}
