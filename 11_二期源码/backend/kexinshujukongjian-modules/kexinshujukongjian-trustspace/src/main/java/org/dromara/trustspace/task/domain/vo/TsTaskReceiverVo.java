package org.dromara.trustspace.task.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.task.domain.TsTaskReceiver;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 任务受理人视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsTaskReceiver.class)
public class TsTaskReceiverVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long taskId;
    private String receiverType;
    private Long receiverId;
    private String receiverName;
    private Long partnerId;
    private String partnerName;
    private String status;
    private Date acceptTime;
    private Date submitTime;
    private Date finishTime;
    private Long transferredFrom;
}
