package org.dromara.trustspace.demand.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 门户「我发布的需求」视图（F-15 / Q-F15）：需求基本信息 + 需求超市审核 / 上架状态
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandMineVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long demandId;
    private String demandNo;
    private String demandName;
    private String industryCode;
    private String demandType;
    private String urgency;
    private BigDecimal budgetMin;
    private BigDecimal budgetMax;
    private String description;
    /** UNCLAIMED / FOLLOWING / CLOSED … */
    private String demandStatus;
    private Integer followCount;
    /** 需求超市：AUDITING 审核中 / ON 已上架 / OFF 已下架 / REJECTED 驳回；null = 未发布到超市 */
    private String shelfStatus;
    private String auditStatus;
    private String auditRemark;
    private Date publishTime;
    private Date createTime;
}
