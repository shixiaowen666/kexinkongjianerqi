package org.dromara.trustspace.phase1.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 一期数据产品本地镜像 ts_p1_product
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_p1_product")
public class TsP1Product implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long productId;
    private String productCode;
    private String productName;
    private String productType;
    private String industryCode;
    private Long subjectId;
    private String subjectName;
    private String deliveryMode;
    private String priceType;
    private BigDecimal price;
    private String priceUnit;
    private String specDesc;
    private String productDesc;
    private String dataScope;
    private String apiDoc;
    private String sampleJson;
    private String scenesJson;
    private String casesJson;
    private String version;
    private Long tradeCount;
    private BigDecimal tradeAmount;
    private String shelfStatus;
    private Date phase1Updated;
    private Date createTime;
    private Date updateTime;
}
