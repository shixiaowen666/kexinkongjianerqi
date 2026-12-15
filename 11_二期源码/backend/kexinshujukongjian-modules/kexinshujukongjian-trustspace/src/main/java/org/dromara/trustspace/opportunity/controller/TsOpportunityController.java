package org.dromara.trustspace.opportunity.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.opportunity.domain.bo.*;
import org.dromara.trustspace.opportunity.domain.vo.TsOpportunityVo;
import org.dromara.trustspace.opportunity.service.ITsOpportunityService;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * P11 商机管理（列表 / 看板 / 阶段 / 协同人 / 关联订单 / 赢单 / 输单）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/opportunity")
public class TsOpportunityController extends BaseController {

    private final ITsOpportunityService oppService;

    /** 商机分页列表（quick=MINE/DEPT/ASSIST；stageList/industryCodes 逗号分隔） */
    @SaCheckPermission("ts:opportunity:query")
    @GetMapping("/list")
    public TableDataInfo<TsOpportunityVo> list(TsOpportunityQueryBo bo, PageQuery pageQuery) {
        return oppService.page(bo, pageQuery);
    }

    /** 看板：全部阶段（每阶段 ≤100），前端按 stage 分组 */
    @SaCheckPermission("ts:opportunity:board")
    @GetMapping("/board")
    public R<List<TsOpportunityVo>> board(TsOpportunityQueryBo bo) {
        return R.ok(oppService.board(bo));
    }

    /** 商机导出 Excel（同列表条件，≤5000 行） */
    @SaCheckPermission("ts:opportunity:query")
    @Log(title = "商机导出", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsOpportunityQueryBo bo, HttpServletResponse response) {
        ExcelUtil.exportExcel(oppService.listForExport(bo), "商机", TsOpportunityVo.class, response);
    }

    /** 一期订单搜索（订单号 / 买方 / 产品名） */
    @SaCheckPermission("ts:opportunity:linkOrder")
    @GetMapping("/orders/search")
    public R<List<P1OrderDTO>> searchOrders(@RequestParam(required = false) String keyword) {
        return R.ok(oppService.searchOrders(keyword));
    }

    /** 商机详情（含协同人 / 阶段日志 / 自动生成的项目） */
    @SaCheckPermission("ts:opportunity:detail")
    @GetMapping("/{opportunityId}")
    public R<TsOpportunityVo> getInfo(@PathVariable Long opportunityId) {
        return R.ok(oppService.getById(opportunityId));
    }

    /** 新建商机（CONTACT 20%，返回 opportunityId） */
    @SaCheckPermission("ts:opportunity:add")
    @Log(title = "商机新建", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/add")
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsOpportunityBo bo) {
        return R.ok(oppService.add(bo));
    }

    /** 编辑商机（终态不可编辑；金额变化写阶段日志） */
    @SaCheckPermission("ts:opportunity:edit")
    @Log(title = "商机编辑", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/edit")
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsOpportunityBo bo) {
        oppService.edit(bo);
        return R.ok();
    }

    /** 阶段推进 / 回退（写 ts_opportunity_stage_log） */
    @SaCheckPermission("ts:opportunity:push")
    @Log(title = "商机阶段变更", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/stage")
    public R<Void> stage(@Validated @RequestBody TsOpportunityStageBo bo) {
        oppService.changeStage(bo);
        return R.ok();
    }

    /** 商机跟进（不改阶段，写阶段日志 + 刷新 last_push_time） */
    @SaCheckPermission("ts:opportunity:push")
    @Log(title = "商机跟进", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/follow")
    public R<Void> follow(@Validated @RequestBody TsOpportunityFollowBo bo) {
        oppService.follow(bo);
        return R.ok();
    }

    /** 设置协同人（全量覆盖 ASSIST，≤5；OWNER 行自动保留） */
    @SaCheckPermission("ts:opportunity:edit")
    @Log(title = "商机协同人", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/member")
    public R<Void> member(@Validated @RequestBody TsOpportunityMemberBo bo) {
        oppService.setMembers(bo);
        return R.ok();
    }

    /** 关联一期订单（不改阶段；已被其他赢单商机占用的订单不可关联） */
    @SaCheckPermission("ts:opportunity:linkOrder")
    @Log(title = "商机关联订单", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/linkOrder")
    public R<Void> linkOrder(@Validated @RequestBody TsOpportunityLinkOrderBo bo) {
        oppService.linkOrder(bo);
        return R.ok();
    }

    /** 赢单：必须关联订单，回填 sign_date / sign_amount，自动生成项目；返回项目 ID */
    @SaCheckPermission("ts:opportunity:push")
    @Log(title = "商机赢单", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/win")
    public R<Long> win(@Validated @RequestBody TsOpportunityWinBo bo) {
        return R.ok(oppService.win(bo));
    }

    /** 输单（原因必填；OTHER 须填写说明） */
    @SaCheckPermission("ts:opportunity:push")
    @Log(title = "商机输单", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/lose")
    public R<Void> lose(@Validated @RequestBody TsOpportunityLoseBo bo) {
        oppService.lose(bo);
        return R.ok();
    }
}
