package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;
import org.dromara.trustspace.reslib.domain.vo.TsSolutionVo;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 门户首页聚合（配置 + 热门产品 + 最新需求 + 推荐数商 + 核心优势 + 场景方案）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalHomeVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private TsPortalSpaceVo config;
    private List<TsPortalTradeItemVo> hotProducts;
    private List<TsPortalDemandVo> latestDemands;
    private List<TsPortalPartnerVo> recommendPartners;
    private List<TsSolutionVo> solutions;
    private List<AdvantageVo> advantages;

    @Data
    public static class AdvantageVo implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String icon;
        private String title;
        private String desc;
    }
}
