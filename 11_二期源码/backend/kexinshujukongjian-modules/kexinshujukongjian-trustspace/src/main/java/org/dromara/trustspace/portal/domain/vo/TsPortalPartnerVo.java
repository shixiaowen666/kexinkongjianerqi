package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 门户数商卡片 / 主页（ts_partner；联系方式脱敏；主页附在架产品）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalPartnerVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long partnerId;
    private String partnerNo;
    private Long subjectId;
    private String partnerName;
    private String displayName;
    private Long logoOssId;
    private String logoUrl;
    private String subjectType;
    private List<String> roles;
    private List<String> capabilityTags;
    private String partnerLevel;
    private String coopStatus;
    private Date coopStartDate;
    private String regionCity;
    private String intro;
    private String capabilityDesc;
    private String businessScope;
    private BigDecimal registerCapital;
    private Date establishDate;
    /** 已脱敏 */
    private String contactName;
    /** 已脱敏 */
    private String contactPhone;
    /** 已脱敏 */
    private String creditCode;
    private BigDecimal ratingScore;
    private Long productCount;
    private Long visitCount;
    private Boolean recommended;
    /** 仅主页返回：本空间在架产品 */
    private List<TsPortalTradeItemVo> products;
}
