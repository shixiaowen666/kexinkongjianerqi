package org.dromara.trustspace.task.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 任务交付物 ts_task_deliverable（按版本号累加）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_task_deliverable")
public class TsTaskDeliverable implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long deliverableId;
    private Long taskId;
    private Long receiverId;
    private Long ossId;
    private String fileName;
    private Long fileSize;
    private Integer versionNo;
    /** SUBMITTED / ACCEPTED / REJECTED */
    private String status;
    private String rejectReason;
    private Date uploadTime;
    private Date reviewTime;
}
