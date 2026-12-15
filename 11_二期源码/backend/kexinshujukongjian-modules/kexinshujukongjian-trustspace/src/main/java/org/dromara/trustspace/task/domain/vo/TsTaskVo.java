package org.dromara.trustspace.task.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.task.domain.TsTask;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 协同任务视图对象（列表：受理人摘要 / 逾期标记；详情：受理人 / 交付物版本 / 日志）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsTask.class)
public class TsTaskVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long taskId;
    private String taskNo;
    private Long spaceId;
    private String spaceName;
    /** 所属空间编码（小写即门户 slug，供「查看伙伴门户主页」拼接 /space/{slug}/merchant） */
    private String spaceCode;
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
    private Long createBy;
    private Date createTime;
    private Date updateTime;
    /** 受理人摘要（逗号） */
    private String receiverNames;
    /** 是否已逾期（deadline 已过且未完成；含 OVERDUE 状态） */
    private Boolean overdue;
    /** 剩余 / 超期天数（负数为超期） */
    private Long daysLeft;
    /** 当前登录人视角的受理记录（伙伴侧 my 列表） */
    private TsTaskReceiverVo myReceiver;
    /** 当前登录人可执行的动作：accept / deliver / submit / transfer / acceptance */
    private List<String> actions;
    private Integer deliverableCount;
    private List<TsTaskReceiverVo> receivers;
    private List<TsTaskDeliverableVo> deliverables;
    private List<TsTaskLogVo> logs;

    /** 任务附件（分派时上传，ts_attachment biz_type=TASK / biz_field=task，含 url 供预览） */
    private List<org.dromara.trustspace.common.domain.AttachmentVo> attachments;
}
