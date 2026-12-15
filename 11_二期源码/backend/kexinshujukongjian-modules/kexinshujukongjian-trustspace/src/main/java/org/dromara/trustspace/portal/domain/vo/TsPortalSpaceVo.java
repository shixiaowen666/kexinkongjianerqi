package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 门户空间配置 Vo（字段对齐 W1 的 TsPortalConfigVo，叠加门户统计 / 栏目解析 / 空间介绍字段）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalSpaceVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long configId;
    private Long spaceId;
    private String spaceName;
    private String spaceCode;
    /** 门户路径段（小写编码） */
    private String slug;
    private String industryCode;
    private String spaceStatus;
    private String portalUrl;
    private String portalTitle;
    private Long logoOssId;
    private String logoUrl;
    private String themeColor;
    private String slogan;
    private String intro;
    private String positioning;
    private String mainSources;
    private String operatorSubject;
    private String industryTags;
    private String columnsJson;
    private List<ColumnVo> columns;
    private Date publishTime;
    private Date effectiveTime;
    private Boolean published;
    private List<BannerVo> banners;
    private List<RecommendVo> recommends;
    private StatVo stats;

    @Data
    public static class ColumnVo implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String code;
        private String name;
        private Integer sort;
        /** 栏目开关（P04 配置，W1 写入；null 视为开启）。架构师 2026-12-12 补：此前字段缺失导致 P04 关闭的栏目门户仍显示 */
        private Boolean enabled;
    }

    @Data
    public static class BannerVo implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long bannerId;
        private Long ossId;
        private String url;
        private String title;
        private String linkUrl;
        private Integer sortNo;
    }

    @Data
    public static class RecommendVo implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long partnerId;
        private String partnerName;
        private String displayName;
        private Long logoOssId;
        private String logoUrl;
        private String partnerLevel;
        private Integer sortNo;
    }

    /** 门户统计（首页 / 空间介绍共用） */
    @Data
    public static class StatVo implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long productCount;
        private Long resourceCount;
        private Long partnerCount;
        private Long demandCount;
        private Long orderCount;
        private BigDecimal tradeAmount;
    }
}
