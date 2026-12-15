package org.dromara.trustspace.report.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 报告生成任务 ts_report_task（W7 · P24 报告中心）
 * <p>
 * 状态机：QUEUED 排队中 → RUNNING 生成中 → SUCCESS 成功 / FAILED 失败；取消 → CANCELED
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_report_task")
public class TsReportTask extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long taskId;
    private String taskNo;
    private String templateCode;
    private String periodValue;
    private String spaceScope;
    private Long spaceId;
    /** 章节编码，逗号分隔 */
    private String sections;
    private String exportFormat;
    private String reportTitle;
    /** 通知收件人 user_id，逗号分隔 */
    private String notifyUserIds;
    private String taskStatus;
    private Integer progress;
    private String failReason;
    private Integer retryCount;
    private Long reportId;
    private Date startTime;
    private Date endTime;
}
