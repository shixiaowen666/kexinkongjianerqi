package org.dromara.trustspace.partner.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.partner.domain.TsPartnerLevelLog;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 伙伴分级流水视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartnerLevelLog.class)
public class TsPartnerLevelLogVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long logId;
    private Long partnerId;
    private String fromLevel;
    private String toLevel;
    private String reason;
    private Long operatorId;
    private String operatorName;
    private Date operateTime;
}
