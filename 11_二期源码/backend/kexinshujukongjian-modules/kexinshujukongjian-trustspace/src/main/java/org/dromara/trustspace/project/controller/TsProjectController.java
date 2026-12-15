package org.dromara.trustspace.project.controller;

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
import org.dromara.trustspace.project.domain.bo.*;
import org.dromara.trustspace.project.domain.vo.TsProjectOverdueScanVo;
import org.dromara.trustspace.project.domain.vo.TsProjectVo;
import org.dromara.trustspace.project.service.ITsProjectService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * P14 项目管理 + 交付与结项（列表 / 详情 / 计划 / 周报 / 纪要 / 交付物 / 风险 / 验收 / 结项 / 终止 / 超期任务）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/project")
public class TsProjectController extends BaseController {

    private final ITsProjectService projectService;

    /** 项目分页列表（quick=MINE/DEPT/OVERDUE/ACCEPTING；statusList 逗号分隔；riskOnly） */
    @SaCheckPermission("ts:project:query")
    @GetMapping("/list")
    public TableDataInfo<TsProjectVo> list(TsProjectQueryBo bo, PageQuery pageQuery) {
        return projectService.page(bo, pageQuery);
    }

    /** 项目导出 Excel（同列表条件，≤5000 行） */
    @SaCheckPermission("ts:project:query")
    @Log(title = "项目导出", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsProjectQueryBo bo, HttpServletResponse response) {
        ExcelUtil.exportExcel(projectService.listForExport(bo), "项目", TsProjectVo.class, response);
    }

    /** 项目详情（成员 / 里程碑 / 周报 / 交付物版本 / 纪要 / 验收记录） */
    @SaCheckPermission("ts:project:detail")
    @GetMapping("/{projectId}")
    public R<TsProjectVo> getInfo(@PathVariable Long projectId) {
        return R.ok(projectService.getById(projectId));
    }

    /** 手动新建项目（须关联一期订单；返回 projectId） */
    @SaCheckPermission("ts:project:add")
    @Log(title = "项目新建", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/add")
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsProjectBo bo) {
        return R.ok(projectService.add(bo));
    }

    /** 编辑项目（只读态拒绝；变更负责人需部门负责人以上） */
    @SaCheckPermission("ts:project:edit")
    @Log(title = "项目编辑", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/edit")
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsProjectBo bo) {
        projectService.edit(bo);
        return R.ok();
    }

    /** 里程碑新增 / 编辑 / 完成标记（≤10；PENDING 首次建计划 → IN_PROGRESS） */
    @SaCheckPermission("ts:project:plan")
    @Log(title = "项目里程碑", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/milestone")
    public R<Long> milestone(@Validated @RequestBody TsProjectMilestoneBo bo) {
        return R.ok(projectService.saveMilestone(bo));
    }

    /** 删除里程碑 */
    @SaCheckPermission("ts:project:plan")
    @Log(title = "项目里程碑", businessType = BusinessType.DELETE)
    @DeleteMapping("/{projectId}/milestone/{milestoneId}")
    public R<Void> removeMilestone(@PathVariable Long projectId, @PathVariable Long milestoneId) {
        projectService.removeMilestone(projectId, milestoneId);
        return R.ok();
    }

    /** 里程碑排序（按 body 顺序重排 sort_no） */
    @SaCheckPermission("ts:project:plan")
    @Log(title = "项目里程碑", businessType = BusinessType.UPDATE)
    @PutMapping("/{projectId}/milestone/sort")
    public R<Void> sortMilestones(@PathVariable Long projectId, @RequestBody List<Long> milestoneIds) {
        projectService.sortMilestones(projectId, milestoneIds);
        return R.ok();
    }

    /** 周报填报（同项目同周 upsert 覆盖；同步项目进度） */
    @SaCheckPermission("ts:project:weekly")
    @Log(title = "项目周报", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/weekly")
    public R<Long> weekly(@Validated @RequestBody TsProjectWeeklyBo bo) {
        return R.ok(projectService.saveWeekly(bo));
    }

    /** 添加沟通纪要 */
    @SaCheckPermission("ts:project:minutes")
    @Log(title = "项目纪要", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/minutes")
    public R<Long> minutes(@Validated @RequestBody TsProjectMinutesBo bo) {
        return R.ok(projectService.addMinutes(bo));
    }

    /** 添加交付物（同标题再次提交即新版本；ossId 经 AttachmentService） */
    @SaCheckPermission("ts:project:deliverable")
    @Log(title = "项目交付物", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/deliverable")
    public R<Long> deliverable(@Validated @RequestBody TsProjectDeliverableBo bo) {
        return R.ok(projectService.addDeliverable(bo));
    }

    /** 删除交付物（含附件） */
    @SaCheckPermission("ts:project:deliverable")
    @Log(title = "项目交付物", businessType = BusinessType.DELETE)
    @DeleteMapping("/{projectId}/deliverable/{deliverableId}")
    public R<Void> removeDeliverable(@PathVariable Long projectId, @PathVariable Long deliverableId) {
        projectService.removeDeliverable(projectId, deliverableId);
        return R.ok();
    }

    /** 风险标记 / 解除（标记须填说明） */
    @SaCheckPermission("ts:project:edit")
    @Log(title = "项目风险", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/risk")
    public R<Void> risk(@Validated @RequestBody TsProjectRiskBo bo) {
        projectService.risk(bo);
        return R.ok();
    }

    /** 发起验收（IN_PROGRESS/DELAYED → 待部门负责人确认；待办 + 消息） */
    @SaCheckPermission("ts:project:acceptance")
    @Log(title = "项目验收", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/acceptance/initiate")
    public R<Long> initiateAcceptance(@Validated @RequestBody TsProjectAcceptBo bo) {
        return R.ok(projectService.initiateAcceptance(bo));
    }

    /** 确认验收（ts_dept_leader / 管理员；result=PASS → DELIVERED，REJECT 意见必填） */
    @SaCheckPermission("ts:projectClose:confirm")
    @Log(title = "项目验收确认", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/acceptance/confirm")
    public R<Void> confirmAcceptance(@Validated @RequestBody TsProjectAcceptBo bo) {
        projectService.confirmAcceptance(bo);
        return R.ok();
    }

    /** 发起结项（DELIVERED → 待部门负责人确认） */
    @SaCheckPermission("ts:projectClose:close")
    @Log(title = "项目结项", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/close")
    public R<Long> initiateClose(@Validated @RequestBody TsProjectAcceptBo bo) {
        return R.ok(projectService.initiateClose(bo));
    }

    /** 确认结项（ts_dept_leader / 管理员；PASS → CLOSED 只读） */
    @SaCheckPermission("ts:projectClose:confirm")
    @Log(title = "项目结项确认", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/close/confirm")
    public R<Void> confirmClose(@Validated @RequestBody TsProjectAcceptBo bo) {
        projectService.confirmClose(bo);
        return R.ok();
    }

    /** 终止项目（原因必填；管理员 / 部门负责人） */
    @SaCheckPermission("ts:project:terminate")
    @Log(title = "项目终止", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/terminate")
    public R<Void> terminate(@Validated @RequestBody TsProjectTerminateBo bo) {
        projectService.terminate(bo);
        return R.ok();
    }

    /** 手动触发超期任务（与每日 01:00 定时任务同逻辑；返回置 DELAYED 行数，供冒烟 / 运维调用） */
    @SaCheckPermission("ts:project:terminate")
    @Log(title = "项目超期任务", businessType = BusinessType.UPDATE)
    @PostMapping("/job/overdue")
    public R<Integer> jobOverdue() {
        return R.ok(projectService.markOverdue());
    }

    /** 超期扫描（手动触发；定时任务每日 01:00 同逻辑）：PENDING/IN_PROGRESS 且计划结束日已过 → DELAYED + 提醒负责人一次，同日幂等 */
    @SaCheckPermission("ts:project:scan")
    @Log(title = "项目超期扫描", businessType = BusinessType.OTHER)
    @PostMapping("/overdueScan")
    public R<TsProjectOverdueScanVo> overdueScan() {
        return R.ok(projectService.overdueScan());
    }
}
