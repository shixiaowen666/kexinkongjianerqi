package org.dromara.trustspace.partner.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 伙伴分级变更流水 ts_partner_level_log
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_partner_level_log")
public class TsPartnerLevelLog implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long logId;
    private Long partnerId;
    private String fromLevel;
    private String toLevel;
    private String reason;
    private Long operatorId;
    private String operatorName;
    private Date operateTime;
}
