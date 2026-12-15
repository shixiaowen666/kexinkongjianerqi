package org.dromara.trustspace.space.domain.bo;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/**
 * 门户配置保存 Bo（配置 + Banner + 推荐伙伴一体提交）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalConfigBo {
    @NotBlank(message = "门户标题不能为空")
    @Size(max = 20, message = "门户标题 ≤20 字")
    private String portalTitle;
    private Long logoOssId;
    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "主题色须为 #RRGGBB")
    private String themeColor;
    @Size(max = 100, message = "标语 ≤100 字")
    private String slogan;
    @Size(max = 200, message = "简介 ≤200 字")
    private String intro;
    /** 栏目 JSON：[{code,label,enabled,sort}] */
    @Size(max = 1000, message = "栏目配置过长")
    private String columnsJson;
    @Valid
    @Size(max = 5, message = "Banner 最多 5 张")
    private List<BannerItem> banners;
    @Size(max = 6, message = "推荐伙伴最多 6 个")
    private List<Long> recommendPartnerIds;

    @Data
    public static class BannerItem {
        private Long ossId;
        @Size(max = 60)
        private String title;
        @Size(max = 255)
        private String linkUrl;
    }
}
