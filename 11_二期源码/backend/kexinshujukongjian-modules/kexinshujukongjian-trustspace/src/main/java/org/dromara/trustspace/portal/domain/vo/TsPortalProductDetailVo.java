package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;

import java.io.Serial;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 门户产品详情（接口说明 / 数据规格 / 应用场景 / 评价 / 成交记录 / 相关推荐）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TsPortalProductDetailVo extends TsPortalTradeItemVo {
    @Serial
    private static final long serialVersionUID = 1L;

    private String specDesc;
    private String dataScope;
    private String apiDoc;
    private String sampleJson;
    private String scenesJson;
    private String casesJson;
    /** 伙伴档案（同主体在本空间的伙伴，可能为空） */
    private Long partnerId;
    private String partnerLevel;
    private List<ReviewVo> reviews;
    private List<TradeRecordVo> tradeRecords;
    private List<TsPortalTradeItemVo> related;

    @Data
    public static class ReviewVo implements java.io.Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long reviewId;
        /** 已脱敏 */
        private String reviewerName;
        private Integer score;
        private String content;
        private Date reviewTime;
    }

    @Data
    public static class TradeRecordVo implements java.io.Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String orderNo;
        /** 已脱敏 */
        private String buyerName;
        private BigDecimal amount;
        private String orderStatus;
        private Date orderTime;
    }
}
