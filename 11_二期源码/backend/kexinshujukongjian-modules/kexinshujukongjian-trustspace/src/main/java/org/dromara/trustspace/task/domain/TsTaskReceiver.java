package org.dromara.trustspace.task.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 任务受理人 ts_task_receiver（PARTNER 伙伴账号 / STAFF 内部员工）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_task_receiver")
public class TsTaskReceiver implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long id;
    private Long taskId;
    private String receiverType;
    private Long receiverId;
    private String receiverName;
    private Long partnerId;
    /** PENDING_ACCEPT / IN_PROGRESS / SUBMITTED / DONE / REJECTED / TRANSFERRED */
    private String status;
    private Date acceptTime;
    private Date submitTime;
    private Date finishTime;
    private Long transferredFrom;
}
