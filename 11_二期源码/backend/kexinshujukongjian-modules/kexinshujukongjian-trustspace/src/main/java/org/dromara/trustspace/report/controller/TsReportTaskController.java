package org.dromara.trustspace.report.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.report.domain.bo.TsReportTaskBo;
import org.dromara.trustspace.report.domain.bo.TsReportTaskQueryBo;
import org.dromara.trustspace.report.domain.vo.TsReportTaskVo;
import org.dromara.trustspace.report.domain.vo.TsReportTemplateVo;
import org.dromara.trustspace.report.service.ITsReportTaskService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 报告中心 · 任务（P24）：模板 / 列表 / 创建 / 详情（进度轮询）/ 重试 / 取消
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/report")
public class TsReportTaskController extends BaseController {

    private final ITsReportTaskService taskService;

    /** 模板列表（日 / 周 / 月 / 季 / 专题 × 章节） */
    @SaCheckPermission("ts:report:query")
    @GetMapping("/templates")
    public R<List<TsReportTemplateVo>> templates() {
        return R.ok(taskService.templates());
    }

    /** 任务列表 */
    @SaCheckPermission("ts:report:query")
    @GetMapping("/task/list")
    public TableDataInfo<TsReportTaskVo> list(TsReportTaskQueryBo bo, PageQuery pageQuery) {
        return taskService.page(bo, pageQuery);
    }

    /** 任务详情（含进度，供前端轮询） */
    @SaCheckPermission("ts:report:query")
    @GetMapping("/task/{taskId}")
    public R<TsReportTaskVo> getTask(@PathVariable Long taskId) {
        return R.ok(taskService.getById(taskId));
    }

    /** 创建生成任务（去重 → 排队 → 异步生成） */
    @SaCheckPermission("ts:report:generate")
    @Log(title = "报告生成任务", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/task/create")
    public R<Long> create(@Validated @RequestBody TsReportTaskBo bo) {
        return R.ok(taskService.create(bo));
    }

    /** 失败重试（上限 3 次） */
    @SaCheckPermission("ts:report:retry")
    @Log(title = "报告生成任务", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/task/{taskId}/retry")
    public R<Void> retry(@PathVariable Long taskId) {
        taskService.retry(taskId);
        return R.ok();
    }

    /** 删除任务（仅管理员；生成中不可删；级联删除报告与文件） */
    @SaCheckPermission("ts:report:remove")
    @Log(title = "报告生成任务", businessType = BusinessType.DELETE)
    @DeleteMapping("/task/{taskId}")
    public R<Void> remove(@PathVariable Long taskId) {
        taskService.remove(taskId);
        return R.ok();
    }

    /** 取消排队中 / 生成中的任务 */
    @SaCheckPermission("ts:report:retry")
    @Log(title = "报告生成任务", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/task/{taskId}/cancel")
    public R<Void> cancel(@PathVariable Long taskId) {
        taskService.cancel(taskId);
        return R.ok();
    }
}
