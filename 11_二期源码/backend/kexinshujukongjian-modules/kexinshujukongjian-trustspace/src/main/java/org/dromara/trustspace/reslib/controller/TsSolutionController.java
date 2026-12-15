package org.dromara.trustspace.reslib.controller;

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
import org.dromara.trustspace.reslib.domain.bo.TsSolutionBo;
import org.dromara.trustspace.reslib.domain.bo.TsSolutionQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsSolutionVo;
import org.dromara.trustspace.reslib.service.ITsSolutionService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 运营资源库 · 场景解决方案（P12 列表与新建 / P13 详情）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/reslib/solution")
public class TsSolutionController extends BaseController {

    private final ITsSolutionService service;

    @SaCheckPermission("ts:solution:query")
    @GetMapping("/list")
    public TableDataInfo<TsSolutionVo> list(TsSolutionQueryBo bo, PageQuery pageQuery) {
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > 100) {
            pageQuery.setPageSize(100);
        }
        return service.page(bo, pageQuery);
    }

    /** 已发布方案（需求引用 / 门户推荐用；登录即可） */
    @GetMapping("/published")
    public R<List<TsSolutionVo>> published(@RequestParam(required = false) String industryCode,
                                           @RequestParam(required = false, defaultValue = "12") Integer limit) {
        return R.ok(service.listPublished(industryCode, limit));
    }

    @SaCheckPermission("ts:solution:query")
    @GetMapping("/{solutionId}")
    public R<TsSolutionVo> detail(@PathVariable @NotNull Long solutionId) {
        return R.ok(service.detail(solutionId));
    }

    @SaCheckPermission("ts:solution:add")
    @Log(title = "场景解决方案", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsSolutionBo bo) {
        return R.ok(service.add(bo));
    }

    @SaCheckPermission("ts:solution:edit")
    @Log(title = "场景解决方案", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsSolutionBo bo) {
        service.edit(bo);
        return R.ok();
    }

    @SaCheckPermission("ts:solution:publish")
    @Log(title = "场景解决方案", businessType = BusinessType.UPDATE)
    @PutMapping("/{solutionId}/publish")
    public R<Void> publish(@PathVariable @NotNull Long solutionId) {
        service.publish(solutionId);
        return R.ok();
    }

    @SaCheckPermission("ts:solution:offline")
    @Log(title = "场景解决方案", businessType = BusinessType.UPDATE)
    @PutMapping("/{solutionId}/offline")
    public R<Void> offline(@PathVariable @NotNull Long solutionId) {
        service.offline(solutionId);
        return R.ok();
    }

    @SaCheckPermission("ts:solution:remove")
    @Log(title = "场景解决方案", businessType = BusinessType.DELETE)
    @DeleteMapping("/{solutionId}")
    public R<Void> remove(@PathVariable @NotNull Long solutionId) {
        service.remove(solutionId);
        return R.ok();
    }

    /** 引用方案到需求（不改方案内容） */
    @SaCheckPermission("ts:solution:reference")
    @Log(title = "场景解决方案", businessType = BusinessType.INSERT)
    @PostMapping("/{solutionId}/reference")
    public R<Long> reference(@PathVariable @NotNull Long solutionId, @RequestParam @NotNull Long demandId) {
        return R.ok(service.reference(solutionId, demandId));
    }
}
