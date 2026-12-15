package org.dromara.trustspace.task.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 任务流转日志 ts_task_log
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_task_log")
public class TsTaskLog implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long logId;
    private Long taskId;
    private String action;
    private String content;
    private Long operatorId;
    private String operatorName;
    private Date operateTime;
}
