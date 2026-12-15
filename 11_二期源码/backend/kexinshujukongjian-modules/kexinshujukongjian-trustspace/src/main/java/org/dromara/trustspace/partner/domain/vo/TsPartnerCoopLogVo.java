package org.dromara.trustspace.partner.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.partner.domain.TsPartnerCoopLog;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 伙伴合作记录视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartnerCoopLog.class)
public class TsPartnerCoopLogVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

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
