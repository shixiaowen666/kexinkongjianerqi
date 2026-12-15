package org.dromara.trustspace.task.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaMode;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.task.domain.bo.TsTaskActionBo;
import org.dromara.trustspace.task.domain.bo.TsTaskBo;
import org.dromara.trustspace.task.domain.bo.TsTaskQueryBo;
import org.dromara.trustspace.task.domain.vo.TsTaskLogVo;
import org.dromara.trustspace.task.domain.vo.TsTaskOverdueScanVo;
import org.dromara.trustspace.task.domain.vo.TsTaskVo;
import org.dromara.trustspace.task.service.ITsTaskService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 任务协同（P20 运营侧 / 伙伴侧「我的任务」）
 * <p>
 * list / {id} / {id}/logs：ts:task:query；my：登录即可（受理人本人）；
 * create / assign：ts:task:assign；transfer：ts:task:transfer；accept：ts:task:accept；
 * deliver：ts:task:upload 或 ts:task:submit；acceptance：ts:task:pass；reject：ts:task:reject；overdueScan：ts:task:scan。
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/task")
public class TsTaskController extends BaseController {

    private final ITsTaskService taskService;

    /** 运营侧列表（空间内；非审计/空间管理员仅本人分派；mineOnly=true 强制本人分派） */
    @SaCheckPermission("ts:task:query")
    @GetMapping("/list")
    public TableDataInfo<TsTaskVo> list(TsTaskQueryBo bo, PageQuery pageQuery) {
        return taskService.page(bo, pageQuery);
    }

    /** 伙伴侧「我的任务」：当前账号为受理人 */
    @SaCheckLogin
    @GetMapping("/my")
    public TableDataInfo<TsTaskVo> my(TsTaskQueryBo bo, PageQuery pageQuery) {
        return taskService.pageMine(bo, pageQuery);
    }

    /** 详情（含受理人 / 交付物版本 / 日志）；受理人本人或空间内有权限者可见 */
    @SaCheckLogin
    @GetMapping("/{taskId}")
    public R<TsTaskVo> getInfo(@PathVariable Long taskId) {
        return R.ok(taskService.getById(taskId));
    }

    @SaCheckLogin
    @GetMapping("/{taskId}/logs")
    public R<List<TsTaskLogVo>> logs(@PathVariable Long taskId) {
        return R.ok(taskService.logs(taskId));
    }

    /** 创建并分派（PAUSED / TERMINATED 伙伴被拒） */
    @SaCheckPermission("ts:task:assign")
    @Log(title = "任务创建分派", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/create")
    public R<Long> create(@Validated @RequestBody TsTaskBo bo) {
        return R.ok(taskService.create(bo));
    }

    /** 追加分派受理人 */
    @SaCheckPermission("ts:task:assign")
    @Log(title = "任务追加分派", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/assign")
    public R<Void> assign(@Validated @RequestBody TsTaskActionBo bo) {
        taskService.assign(bo);
        return R.ok();
    }

    /** 转交（管理员指定 fromReceiverId；伙伴转交本人受理记录） */
    @SaCheckPermission(value = {"ts:task:transfer", "ts:task:accept"}, mode = SaMode.OR)
    @Log(title = "任务转交", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/transfer")
    public R<Void> transfer(@Validated @RequestBody TsTaskActionBo bo) {
        taskService.transfer(bo);
        return R.ok();
    }

    /** 受理（受理人本人） */
    @SaCheckPermission("ts:task:accept")
    @Log(title = "任务受理", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/accept")
    public R<Void> accept(@Validated @RequestBody TsTaskActionBo bo) {
        taskService.accept(bo);
        return R.ok();
    }

    /** 上传交付物（版本累加）并提交验收 */
    @SaCheckPermission(value = {"ts:task:upload", "ts:task:submit"}, mode = SaMode.OR)
    @Log(title = "任务交付", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/deliver")
    public R<Void> deliver(@Validated @RequestBody TsTaskActionBo bo) {
        taskService.deliver(bo);
        return R.ok();
    }

    /** 验收通过（可带评分 0–5 写伙伴合作记录） */
    @SaCheckPermission("ts:task:pass")
    @Log(title = "任务验收通过", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/acceptance")
    public R<Void> acceptance(@Validated @RequestBody TsTaskActionBo bo) {
        taskService.acceptance(bo);
        return R.ok();
    }

    /** 验收驳回（原因必填；deliverableIds 为空则全部当前版本） */
    @SaCheckPermission("ts:task:reject")
    @Log(title = "任务验收驳回", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/reject")
    public R<Void> reject(@Validated @RequestBody TsTaskActionBo bo) {
        taskService.reject(bo);
        return R.ok();
    }

    /** 逾期扫描（手动触发；定时任务每日 09:00 同逻辑）：置 OVERDUE + 提醒受理人与分派人，同日幂等 */
    @SaCheckPermission("ts:task:scan")
    @Log(title = "任务逾期扫描", businessType = BusinessType.OTHER)
    @PostMapping("/overdueScan")
    public R<TsTaskOverdueScanVo> overdueScan() {
        return R.ok(taskService.overdueScan());
    }
}
