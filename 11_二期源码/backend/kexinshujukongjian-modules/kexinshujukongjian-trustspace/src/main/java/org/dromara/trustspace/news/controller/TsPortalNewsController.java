package org.dromara.trustspace.news.controller;

import cn.dev33.satoken.annotation.SaIgnore;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.news.domain.vo.TsPortalNewsVo;
import org.dromara.trustspace.news.service.ITsSpaceNewsService;
import org.dromara.trustspace.portal.service.support.PortalSupport;
import org.dromara.trustspace.space.domain.TsSpace;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 子空间门户「新闻中心」公开接口（免登录只读；F-3 / Q-F3，门户第 7 栏目 news）
 * <p>
 * 契约（R7 冻结）：
 * <ul>
 *   <li>GET /trustspace/portal/{slug}/news?keyword&amp;pageNum&amp;pageSize → TableDataInfo&lt;TsPortalNewsVo&gt;（仅 PUBLISHED，置顶优先，不含正文）</li>
 *   <li>GET /trustspace/portal/{slug}/news/top?limit → R&lt;List&lt;TsPortalNewsVo&gt;&gt;（首页资讯区块；limit 默认 3、上限 10）</li>
 *   <li>GET /trustspace/portal/{slug}/news/{newsId} → R&lt;TsPortalNewsVo&gt;（含正文；阅读量 +1 并写 ts_visit_log NEWS）</li>
 * </ul>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@SaIgnore
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/portal/{slug}/news")
public class TsPortalNewsController extends BaseController {

    private final ITsSpaceNewsService service;
    private final PortalSupport support;

    /** 新闻分页（仅 PUBLISHED；不含正文） */
    @GetMapping
    public TableDataInfo<TsPortalNewsVo> page(@PathVariable String slug, @RequestParam(required = false) String keyword, PageQuery pageQuery) {
        TsSpace space = support.resolve(slug);
        return service.portalPage(space.getSpaceId(), keyword, pageQuery);
    }

    /** 置顶 / 最新新闻（首页资讯区块） */
    @GetMapping("/top")
    public R<List<TsPortalNewsVo>> top(@PathVariable String slug, @RequestParam(required = false, defaultValue = "3") Integer limit) {
        TsSpace space = support.resolve(slug);
        return R.ok(service.portalTop(space.getSpaceId(), limit));
    }

    /** 新闻详情（含正文；阅读量 +1） */
    @GetMapping("/{newsId}")
    public R<TsPortalNewsVo> get(@PathVariable String slug, @PathVariable @NotNull Long newsId) {
        TsSpace space = support.resolve(slug);
        return R.ok(service.portalGet(space.getSpaceId(), newsId));
    }
}
