package org.dromara.trustspace.portal.controller;

import cn.dev33.satoken.annotation.SaIgnore;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.portal.domain.bo.*;
import org.dromara.trustspace.portal.domain.vo.*;
import org.dromara.trustspace.portal.service.ITsPortalPublicService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 子空间门户公开接口（免登录，按 slug=fin/cul/med/ind/geo/met/log 取数；只返回已生效空间、在架对象、脱敏字段）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@SaIgnore
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/portal/{slug}")
public class TsPortalPublicController extends BaseController {

    private final ITsPortalPublicService service;

    /** 门户配置（标题 / 主题色 / 栏目 / Banner / 推荐数商 / 统计）；preview=1 且已登录可看停用空间 */
    @GetMapping("/config")
    public R<TsPortalSpaceVo> config(@PathVariable String slug, @RequestParam(required = false, defaultValue = "false") boolean preview) {
        return R.ok(service.config(slug, preview));
    }

    /** 首页聚合：配置 + 热门产品 8 + 最新需求 6 + 推荐数商 6 + 场景方案 4 + 核心优势 */
    @GetMapping("/home")
    public R<TsPortalHomeVo> home(@PathVariable String slug) {
        return R.ok(service.home(slug));
    }

    /** 交易大厅：在架产品 / 资源统一卡片（objType / subType / priceType / 价格区间 / updateFreq / orderBy=hot|new|visit|priceAsc|priceDesc） */
    @GetMapping("/trade")
    public TableDataInfo<TsPortalTradeItemVo> trade(@PathVariable String slug, TsPortalTradeQueryBo bo, PageQuery pageQuery) {
        return service.trade(slug, bo, pageQuery);
    }

    /** 产品详情（规格 / 接口说明 / 场景 / 评价 / 成交记录 / 相关推荐；埋访问点） */
    @GetMapping("/product/{productId}")
    public R<TsPortalProductDetailVo> product(@PathVariable String slug, @PathVariable @NotNull Long productId) {
        return R.ok(service.product(slug, productId));
    }

    /** 资源详情（字段清单 / 样例 / 相关推荐；埋访问点） */
    @GetMapping("/resource/{resourceId}")
    public R<TsPortalResourceDetailVo> resource(@PathVariable String slug, @PathVariable @NotNull Long resourceId) {
        return R.ok(service.resource(slug, resourceId));
    }

    /** 需求大厅（在架需求，默认 10 条 / 页，加载更多） */
    @GetMapping("/demand")
    public TableDataInfo<TsPortalDemandVo> demands(@PathVariable String slug, TsPortalDemandQueryBo bo, PageQuery pageQuery) {
        return service.demands(slug, bo, pageQuery);
    }

    /** 需求详情（联系人脱敏；埋访问点） */
    @GetMapping("/demand/{demandId}")
    public R<TsPortalDemandVo> demand(@PathVariable String slug, @PathVariable @NotNull Long demandId) {
        return R.ok(service.demand(slug, demandId));
    }

    /** 数商大厅（合作中伙伴；等级优先；手机号 / 信用代码脱敏） */
    @GetMapping("/merchant")
    public TableDataInfo<TsPortalPartnerVo> merchants(@PathVariable String slug, TsPortalPartnerQueryBo bo, PageQuery pageQuery) {
        return service.merchants(slug, bo, pageQuery);
    }

    /** 数商主页（档案 + 本空间在架产品；埋访问点） */
    @GetMapping("/merchant/{partnerId}")
    public R<TsPortalPartnerVo> merchant(@PathVariable String slug, @PathVariable @NotNull Long partnerId) {
        return R.ok(service.merchant(slug, partnerId));
    }

    /** 空间介绍（intro / positioning / main_sources / 运营主体 / 统计 / 核心优势 / 战略伙伴） */
    @GetMapping("/about")
    public R<TsPortalAboutVo> about(@PathVariable String slug) {
        return R.ok(service.about(slug));
    }

    /** 发起咨询（产品 / 需求响应 / 资源 / 伙伴）；未登录需留资；同 IP 每分钟 ≤5 次 */
    @RepeatSubmit
    @PostMapping("/consult")
    public R<Long> consult(@PathVariable String slug, @Validated @RequestBody TsPortalConsultBo bo) {
        return R.ok("咨询已提交，运营人员将尽快与您联系", service.consult(slug, bo));
    }

    /** 访问埋点（异步写 ts_visit_log；同 IP 每分钟 ≤60 次） */
    @PostMapping("/visit")
    public R<Void> visit(@PathVariable String slug, @Validated @RequestBody TsPortalVisitBo bo) {
        service.visit(slug, bo);
        return R.ok();
    }
}
