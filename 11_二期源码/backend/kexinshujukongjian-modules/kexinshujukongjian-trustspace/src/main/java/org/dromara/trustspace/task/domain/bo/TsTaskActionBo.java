package org.dromara.trustspace.task.domain.bo;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 任务动作入参（分派 / 转交 / 受理 / 交付 / 提交验收 / 验收通过 / 驳回 共用，按动作取字段）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsTaskActionBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "任务 ID 不能为空")
    private Long taskId;

    /** 分派 / 转交：新受理人（转交只取第一个） */
    @Valid
    private List<TsTaskReceiverBo> receivers;

    /** 转交：被转交的受理记录 ID（管理员转交时必填；伙伴自己转交则取本人） */
    private Long fromReceiverId;

    /** 交付：本次上传的 ossId（可多个，每个生成一条交付物记录，版本号自增） */
    private List<Long> ossIds;

    /** 验收驳回：逐项驳回的交付物 ID（为空=全部当前版本） */
    private List<Long> deliverableIds;

    /** 意见 / 驳回原因（驳回必填） */
    @Size(max = 500, message = "意见不超过 500 字")
    private String opinion;

    /** 验收通过时顺带评分（0–5，写伙伴合作记录） */
    private java.math.BigDecimal score;
}
