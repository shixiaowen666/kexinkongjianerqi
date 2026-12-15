package org.dromara.trustspace.reslib.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 数据产品目录卡片（一期产品 + 二期热度 / 访问量 / 空间绑定）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsProductCardVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long productId;
    private String productCode;
    private String productName;
    private String productType;
    private String industryCode;
    private Long subjectId;
    private String subjectName;
    /** 字典 ts_delivery_mode */
    private String deliveryMode;
    /** FIXED / NEGOTIABLE */
    private String priceType;
    private BigDecimal price;
    private String priceUnit;
    private String productDesc;
    private String version;
    private Long tradeCount;
    private BigDecimal tradeAmount;
    /** 字典 ts_heat_tag：HOT / ACTIVE / NEW */
    private String heatTag;
    private Long visitCount;
    private String spaceShelfStatus;
    private Date updateTime;
}
