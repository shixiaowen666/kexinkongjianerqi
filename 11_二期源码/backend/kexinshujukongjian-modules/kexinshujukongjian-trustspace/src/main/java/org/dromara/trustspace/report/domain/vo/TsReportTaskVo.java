package org.dromara.trustspace.report.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.report.domain.TsReportTask;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 报告任务视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsReportTask.class)
public class TsReportTaskVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long taskId;
    private String taskNo;
    private String templateCode;
    private String templateName;
    private String periodValue;
    private String spaceScope;
    private Long spaceId;
    private String spaceName;
    private String sections;
    private List<String> sectionList;
    private String exportFormat;
    private String reportTitle;
    private String notifyUserIds;
    private String taskStatus;
    private Integer progress;
    private String failReason;
    private Integer retryCount;
    private Long reportId;
    private Date startTime;
    private Date endTime;
    private Long createBy;
    private String createByName;
    private Date createTime;
    private Date updateTime;
    /** 当前登录人可重试 / 可取消 */
    private Boolean canRetry;
    private Boolean canCancel;
    /** 耗时（秒） */
    private Long costSeconds;
}
