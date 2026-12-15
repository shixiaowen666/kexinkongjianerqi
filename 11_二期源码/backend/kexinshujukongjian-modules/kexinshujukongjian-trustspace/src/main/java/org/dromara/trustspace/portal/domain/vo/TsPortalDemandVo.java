package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;

/**
 * 门户需求卡片 / 详情（ts_demand_shelf(ON) ⋈ ts_demand；联系人手机号脱敏）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalDemandVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long shelfId;
    private Long demandId;
    private String demandNo;
    private String demandName;
    private String proposerType;
    private String proposerName;
    private String industryCode;
    private String demandType;
    private String urgency;
    private BigDecimal budgetMin;
    private BigDecimal budgetMax;
    private String description;
    private LocalDate expectedDate;
    private String demandStatus;
    private String tags;
    private String contactName;
    private String contactPhone;
    private Integer followCount;
    private String shelfDesc;
    private LocalDate validUntil;
    private Date publishTime;
    private Long visitCount;
    private Long consultCount;
}
