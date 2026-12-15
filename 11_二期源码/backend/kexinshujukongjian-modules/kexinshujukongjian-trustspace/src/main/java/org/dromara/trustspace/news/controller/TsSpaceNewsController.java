package org.dromara.trustspace.news.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.news.domain.bo.TsSpaceNewsBo;
import org.dromara.trustspace.news.domain.bo.TsSpaceNewsQueryBo;
import org.dromara.trustspace.news.domain.vo.TsSpaceNewsVo;
import org.dromara.trustspace.news.service.ITsSpaceNewsService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 子空间新闻管理（行业空间端 P04 门户配置「新闻中心」页签；F-3 / Q-F3）
 * <p>
 * 权限码 ts:spaceNews:*；管理员 / 操作员任意空间，其余角色仅本人负责 / 成员空间（Service checkAccess）。
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/space/news")
public class TsSpaceNewsController extends BaseController {

    private final ITsSpaceNewsService service;

    /** 列表（不含正文；spaceId 为空取 X-Space-Id） */
    @SaCheckPermission("ts:spaceNews:query")
    @GetMapping("/list")
    public TableDataInfo<TsSpaceNewsVo> list(TsSpaceNewsQueryBo bo, PageQuery pageQuery) {
        return service.page(bo, pageQuery);
    }

    /** 详情（含正文，不计阅读量） */
    @SaCheckPermission("ts:spaceNews:query")
    @GetMapping("/{newsId}")
    public R<TsSpaceNewsVo> getInfo(@PathVariable @NotNull Long newsId) {
        return R.ok(service.getById(newsId));
    }

    /** 新增（saveAsDraft=true 存草稿；默认直接发布） */
    @SaCheckPermission("ts:spaceNews:add")
    @Log(title = "子空间新闻", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsSpaceNewsBo bo) {
        return R.ok(service.add(bo));
    }

    /** 编辑 */
    @SaCheckPermission("ts:spaceNews:edit")
    @Log(title = "子空间新闻", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsSpaceNewsBo bo) {
        service.edit(bo);
        return R.ok();
    }

    /** 发布 */
    @SaCheckPermission("ts:spaceNews:publish")
    @Log(title = "子空间新闻", businessType = BusinessType.UPDATE)
    @PutMapping("/{newsId}/publish")
    public R<Void> publish(@PathVariable @NotNull Long newsId) {
        service.publish(newsId, true);
        return R.ok();
    }

    /** 下线 */
    @SaCheckPermission("ts:spaceNews:publish")
    @Log(title = "子空间新闻", businessType = BusinessType.UPDATE)
    @PutMapping("/{newsId}/offline")
    public R<Void> offline(@PathVariable @NotNull Long newsId) {
        service.publish(newsId, false);
        return R.ok();
    }

    /** 置顶 / 取消置顶（同空间 ≤3） */
    @SaCheckPermission("ts:spaceNews:top")
    @Log(title = "子空间新闻", businessType = BusinessType.UPDATE)
    @PutMapping("/{newsId}/top")
    public R<Void> top(@PathVariable @NotNull Long newsId, @RequestParam(defaultValue = "true") boolean top) {
        service.setTop(newsId, top);
        return R.ok();
    }

    /** 删除（已发布需先下线） */
    @SaCheckPermission("ts:spaceNews:remove")
    @Log(title = "子空间新闻", businessType = BusinessType.DELETE)
    @DeleteMapping("/{newsId}")
    public R<Void> remove(@PathVariable @NotNull Long newsId) {
        service.remove(newsId);
        return R.ok();
    }
}
