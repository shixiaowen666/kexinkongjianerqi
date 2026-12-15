package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 交易大厅卡片（产品 / 资源 统一卡片；来源 ts_shelf_item(ON) + 一期 Gateway）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalTradeItemVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long itemId;
    /** PRODUCT / RESOURCE */
    private String objType;
    private Long objId;
    private String objCode;
    private String objName;
    /** 产品：API/DATASET/REPORT/MODEL；资源：API/DATASET/FILE */
    private String objSubType;
    private String industryCode;
    private Long subjectId;
    private String subjectName;
    /** 产品交付方式（字典 ts_delivery_mode） */
    private String deliveryMode;
    /** 资源更新频率 */
    private String updateFreq;
    private String dataScale;
    private String securityLevel;
    /** FIXED / NEGOTIABLE；资源为 null（面议） */
    private String priceType;
    private BigDecimal price;
    private String priceUnit;
    private String summary;
    private String version;
    private Long tradeCount;
    private BigDecimal tradeAmount;
    private Long visitCount;
    /** HOT / ACTIVE / NEW */
    private String heatTag;
    private BigDecimal reviewScore;
    private Long reviewCount;
    private String shelfDesc;
    private Date shelfTime;
    private Date updateTime;
}
