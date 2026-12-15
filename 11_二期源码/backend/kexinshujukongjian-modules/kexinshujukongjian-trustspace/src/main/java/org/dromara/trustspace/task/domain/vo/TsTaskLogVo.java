package org.dromara.trustspace.task.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.task.domain.TsTaskLog;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 任务流转日志视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsTaskLog.class)
public class TsTaskLogVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long logId;
    private Long taskId;
    private String action;
    private String content;
    private Long operatorId;
    private String operatorName;
    private Date operateTime;
}
