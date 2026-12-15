package org.dromara.trustspace.space.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 门户配置 Vo（P04 / 门户端共用）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalConfigVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long configId;
    private Long spaceId;
    private String spaceName;
    private String spaceCode;
    private String industryCode;
    private String spaceStatus;
    private String portalUrl;
    private String portalTitle;
    private Long logoOssId;
    private String logoUrl;
    private String themeColor;
    private String slogan;
    private String intro;
    private String columnsJson;
    private Date publishTime;
    private Date updateTime;
    /** 空间已生效才可编辑 */
    private Boolean editable;
    private List<BannerVo> banners;
    private List<RecommendVo> recommends;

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
        private String partnerLevel;
        private Integer sortNo;
    }
}
