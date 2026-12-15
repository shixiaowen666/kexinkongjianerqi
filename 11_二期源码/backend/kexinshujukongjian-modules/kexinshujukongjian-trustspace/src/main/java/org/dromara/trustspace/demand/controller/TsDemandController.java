package org.dromara.trustspace.demand.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaMode;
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
import org.dromara.trustspace.demand.domain.bo.*;
import org.dromara.trustspace.demand.domain.vo.TsDemandVo;
import org.dromara.trustspace.demand.domain.vo.TsMatchLogVo;
import org.dromara.trustspace.demand.service.ITsDemandService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 需求域 · P02 需求库 / P03 需求超市（生态管理端）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/demand")
public class TsDemandController extends BaseController {

    private final ITsDemandService service;

    /** 需求库列表（数据权限见 Service；分页 ≤100） */
    @SaCheckPermission("ts:demand:query")
    @GetMapping("/list")
    public TableDataInfo<TsDemandVo> list(TsDemandQueryBo bo, PageQuery pageQuery) {
        return service.page(bo, pageQuery);
    }

    /** 需求库统计卡：total / DRAFT / UNCLAIMED / FOLLOWING / CLOSED / market / toClue */
    @SaCheckPermission("ts:demand:query")
    @GetMapping("/stats")
    public R<Map<String, Long>> stats(TsDemandQueryBo bo) {
        return R.ok(service.stats(bo));
    }

    /** 需求超市：tab=UNCLAIMED（默认，按部门）/ CLAIMED / MINE */
    @SaCheckPermission("ts:demandMarket:query")
    @GetMapping("/market/list")
    public TableDataInfo<TsDemandVo> marketList(TsDemandQueryBo bo, PageQuery pageQuery) {
        return service.marketPage(bo, pageQuery);
    }

    /** 详情（含跟进 / 认领记录 / 最近一次匹配 / 附件） */
    @SaCheckPermission(value = {"ts:demand:query", "ts:demandMarket:query"}, mode = SaMode.OR)
    @GetMapping("/{demandId}")
    public R<TsDemandVo> getInfo(@PathVariable @NotNull Long demandId) {
        return R.ok(service.getById(demandId));
    }

    /** 查看联系人手机号明文（留痕） */
    @SaCheckPermission(value = {"ts:demand:query", "ts:demandMarket:query"}, mode = SaMode.OR)
    @GetMapping("/{demandId}/contact")
    public R<String> contact(@PathVariable @NotNull Long demandId) {
        return R.ok("ok", service.viewContactPhone(demandId));
    }

    /** 录入客户需求（STAFF）：saveAsDraft=true 存草稿，否则直接进入待认领 */
    @SaCheckPermission("ts:demand:add")
    @Log(title = "需求库", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/add")
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsDemandBo bo) {
        return R.ok(service.add(bo));
    }

    @SaCheckPermission("ts:demand:edit")
    @Log(title = "需求库", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/edit")
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsDemandBo bo) {
        service.edit(bo);
        return R.ok();
    }

    /** 删除草稿 */
    @SaCheckPermission("ts:demand:remove")
    @Log(title = "需求库", businessType = BusinessType.DELETE)
    @DeleteMapping("/{demandId}")
    public R<Void> remove(@PathVariable @NotNull Long demandId) {
        service.removeDraft(demandId);
        return R.ok();
    }

    /** 跟进（仅跟进中；认领人 / 部门负责人 / 管理员） */
    @SaCheckPermission("ts:demand:follow")
    @Log(title = "需求跟进", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/follow")
    public R<Long> follow(@Validated @RequestBody TsDemandFollowBo bo) {
        return R.ok(service.follow(bo));
    }

    /** 认领（待认领 → 跟进中；按 owner_dept_id 限定部门，乐观锁防重复） */
    @SaCheckPermission("ts:demandMarket:claim")
    @Log(title = "需求认领", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/claim")
    public R<Void> claim(@Validated @RequestBody TsDemandActionBo bo) {
        service.claim(bo);
        return R.ok();
    }

    /** 释放认领（跟进中 → 待认领；原因必填） */
    @SaCheckPermission("ts:demandMarket:release")
    @Log(title = "需求认领", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/release")
    public R<Void> release(@Validated @RequestBody TsDemandActionBo bo) {
        service.release(bo);
        return R.ok();
    }

    /** 关闭需求（原因必填；审核中的超市发布自动撤回） */
    @SaCheckPermission("ts:demand:close")
    @Log(title = "需求库", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/close")
    public R<Void> close(@Validated @RequestBody TsDemandActionBo bo) {
        service.close(bo);
        return R.ok();
    }

    /** 发布到需求超市：写 ts_demand_shelf(PENDING/AUDITING) + ts_admin 待办，返回 shelfId；审核由 W1 的 shelfAudit 完成 */
    @SaCheckPermission("ts:demand:publish")
    @Log(title = "需求发布", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/publish")
    public R<Long> publish(@Validated @RequestBody TsDemandPublishBo bo) {
        return R.ok(service.publish(bo));
    }

    /** 撤回发布（仅审核中；发布人或管理员） */
    @SaCheckPermission("ts:demand:publish")
    @Log(title = "需求发布", businessType = BusinessType.UPDATE)
    @PutMapping("/{demandId}/withdrawPublish")
    public R<Void> withdrawPublish(@PathVariable @NotNull Long demandId) {
        service.withdrawPublish(demandId);
        return R.ok();
    }

    /** 执行需求匹配（规则打分，Top10 产品 / 方案 / 伙伴，写 ts_match_log） */
    @SaCheckPermission("ts:demand:match")
    @Log(title = "需求匹配", businessType = BusinessType.OTHER)
    @PostMapping("/{demandId}/match")
    public R<TsMatchLogVo> match(@PathVariable @NotNull Long demandId) {
        return R.ok(service.match(demandId));
    }

    /** 匹配历史（倒序 ≤20，最近一条含结果明细） */
    @SaCheckPermission("ts:demand:match")
    @GetMapping("/{demandId}/match/history")
    public R<List<TsMatchLogVo>> matchHistory(@PathVariable @NotNull Long demandId) {
        return R.ok(service.matchHistory(demandId));
    }

    /** 转为线索：写 ts_clue 并回填 demand.clue_id，返回 clueId（契约与 W5 对齐） */
    @SaCheckPermission("ts:demand:toClue")
    @Log(title = "需求转线索", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/toClue")
    public R<Long> toClue(@Validated @RequestBody TsDemandToClueBo bo) {
        return R.ok(service.toClue(bo));
    }
}
