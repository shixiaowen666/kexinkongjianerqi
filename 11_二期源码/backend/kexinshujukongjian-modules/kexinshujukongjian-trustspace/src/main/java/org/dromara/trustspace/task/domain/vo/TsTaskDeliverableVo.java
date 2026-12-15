package org.dromara.trustspace.task.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.task.domain.TsTaskDeliverable;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 任务交付物视图对象（含 OSS 地址）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsTaskDeliverable.class)
public class TsTaskDeliverableVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long deliverableId;
    private Long taskId;
    private Long receiverId;
    private String receiverName;
    private Long ossId;
    private String fileName;
    private Long fileSize;
    private Integer versionNo;
    private String status;
    private String rejectReason;
    private Date uploadTime;
    private Date reviewTime;
    private String url;
}
