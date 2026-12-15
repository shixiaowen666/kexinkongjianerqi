package org.dromara.trustspace.common.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 审批流转日志 ts_approve_log
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_approve_log")
public class TsApproveLog implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long logId;
    private String bizType;
    private Long bizId;
    private String nodeName;
    private String action;
    private String fromStatus;
    private String toStatus;
    private String opinion;
    private Long operatorId;
    private String operatorName;
    private Date operateTime;
}
