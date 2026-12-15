package org.dromara.trustspace.knowledge.controller;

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
import org.dromara.trustspace.knowledge.domain.bo.TsKnowledgeBo;
import org.dromara.trustspace.knowledge.domain.bo.TsKnowledgeQueryBo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgeTreeVo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgeVo;
import org.dromara.trustspace.knowledge.service.ITsKnowledgeService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 知识体系支撑 · P07（生态管理端）：9 栏目知识树 / 发布编辑 / 置顶 ≤3 / 阅读量；P08/P09 政策法规详情 = column=POLICY 的详情
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/knowledge")
public class TsKnowledgeController extends BaseController {

    private final ITsKnowledgeService service;

    /** 知识列表（不含正文；置顶优先；他人草稿不可见） */
    @SaCheckPermission("ts:knowledge:query")
    @GetMapping("/list")
    public TableDataInfo<TsKnowledgeVo> list(TsKnowledgeQueryBo bo, PageQuery pageQuery) {
        return service.page(bo, pageQuery);
    }

    /** 9 栏目知识树（固定顺序 + 已发布 / 草稿 / 置顶 计数） */
    @SaCheckPermission("ts:knowledge:query")
    @GetMapping("/tree")
    public R<List<TsKnowledgeTreeVo>> tree() {
        return R.ok(service.tree());
    }

    /** 置顶知识（≤3，已发布） */
    @SaCheckPermission("ts:knowledge:query")
    @GetMapping("/top")
    public R<List<TsKnowledgeVo>> listTop() {
        return R.ok(service.listTop());
    }

    /** 详情（阅读量 +1 并写 ts_visit_log KNOWLEDGE；preview=true 不计数，编辑回显用） */
    @SaCheckPermission("ts:knowledge:detail")
    @GetMapping("/{knowledgeId}")
    public R<TsKnowledgeVo> getInfo(@PathVariable @NotNull Long knowledgeId, @RequestParam(required = false, defaultValue = "false") Boolean preview) {
        return R.ok(service.getById(knowledgeId, !Boolean.TRUE.equals(preview)));
    }

    /** 发布知识（saveAsDraft=true 存草稿） */
    @SaCheckPermission("ts:knowledge:add")
    @Log(title = "知识体系", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/add")
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsKnowledgeBo bo) {
        return R.ok(service.add(bo));
    }

    /** 编辑知识（草稿 / 已发布均可改；saveAsDraft=true 回到草稿；附件整体替换） */
    @SaCheckPermission("ts:knowledge:edit")
    @Log(title = "知识体系", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/edit")
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsKnowledgeBo bo) {
        service.edit(bo);
        return R.ok();
    }

    /** 发布 / 取消发布（publish=false 回到草稿并取消置顶） */
    @SaCheckPermission("ts:knowledge:edit")
    @Log(title = "知识体系", businessType = BusinessType.UPDATE)
    @PutMapping("/{knowledgeId}/publish")
    public R<Void> publish(@PathVariable @NotNull Long knowledgeId, @RequestParam(required = false, defaultValue = "true") Boolean publish) {
        service.publish(knowledgeId, !Boolean.FALSE.equals(publish));
        return R.ok();
    }

    /** 置顶 / 取消置顶（全局 ≤3，超出报错） */
    @SaCheckPermission("ts:knowledge:top")
    @Log(title = "知识体系", businessType = BusinessType.UPDATE)
    @PutMapping("/{knowledgeId}/top")
    public R<Void> top(@PathVariable @NotNull Long knowledgeId, @RequestParam(required = false, defaultValue = "true") Boolean top) {
        service.top(knowledgeId, !Boolean.FALSE.equals(top));
        return R.ok();
    }

    /** 删除知识（逻辑删除；同时清理附件） */
    @SaCheckPermission("ts:knowledge:remove")
    @Log(title = "知识体系", businessType = BusinessType.DELETE)
    @DeleteMapping("/{knowledgeId}")
    public R<Void> remove(@PathVariable @NotNull Long knowledgeId) {
        service.remove(knowledgeId);
        return R.ok();
    }
}
