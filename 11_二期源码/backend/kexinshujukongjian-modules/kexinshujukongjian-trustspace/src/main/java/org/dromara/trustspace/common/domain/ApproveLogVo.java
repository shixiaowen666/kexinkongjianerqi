package org.dromara.trustspace.common.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 审批流转日志 VO（流程节点 / 审核意见 时间线）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class ApproveLogVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long logId;
    private String nodeName;
    private String action;
    private String actionLabel;
    private String fromStatus;
    private String toStatus;
    private String opinion;
    private Long operatorId;
    private String operatorName;
    private Date operateTime;
}
