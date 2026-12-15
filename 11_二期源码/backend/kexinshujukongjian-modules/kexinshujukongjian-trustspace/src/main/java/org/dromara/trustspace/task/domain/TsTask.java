package org.dromara.trustspace.task.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 协同任务 ts_task
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_task")
public class TsTask extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long taskId;
    private String taskNo;
    private Long spaceId;
    private String title;
    private String taskType;
    private String refType;
    private Long refId;
    private String refName;
    private String description;
    private String priority;
    private Date deadline;
    private Long assignerId;
    private String assignerName;
    private String taskStatus;
    private Date finishTime;
    @TableLogic
    private String delFlag;
}
