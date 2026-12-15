package org.dromara.trustspace.partner.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 伙伴合作记录 / 贡献明细 / 评级记录 / 状态变更 ts_partner_coop_log
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_partner_coop_log")
public class TsPartnerCoopLog implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long logId;
    private Long partnerId;
    private String logType;
    private String refType;
    private Long refId;
    private String title;
    private BigDecimal score;
    private BigDecimal amount;
    private String result;
    private String content;
    private Long operatorId;
    private String operatorName;
    private Date logTime;
}
