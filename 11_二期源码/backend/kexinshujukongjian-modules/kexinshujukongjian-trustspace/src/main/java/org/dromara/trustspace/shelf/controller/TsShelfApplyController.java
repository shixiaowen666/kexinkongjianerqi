package org.dromara.trustspace.shelf.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaMode;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.shelf.domain.bo.TsShelfApplyQueryBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfAuditBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfSubmitBo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfApplyDetailVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfApplyVo;
import org.dromara.trustspace.shelf.service.ITsShelfApplyService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 上下架申请（P06 上下架审批 / P07 发起上架）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/shelf/apply")
public class TsShelfApplyController extends BaseController {

    private final ITsShelfApplyService applyService;

    /** 申请列表：objType=RESOURCE|PRODUCT；auditStatusList=PENDING,APPROVED,REJECTED；空间取 X-Space-Id（或 spaceId） */
    @SaCheckPermission(value = {"ts:shelfAudit:query", "ts:shelf:query"}, mode = SaMode.OR)
    @GetMapping("/list")
    public TableDataInfo<TsShelfApplyVo> list(TsShelfApplyQueryBo bo, PageQuery pageQuery) {
        return applyService.page(bo, pageQuery);
    }

    /** 导出审批清单（导出即当前视图） */
    @SaCheckPermission("ts:shelfAudit:export")
    @Log(title = "上下架申请", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsShelfApplyQueryBo bo, HttpServletResponse response) {
        List<TsShelfApplyVo> list = applyService.listForExport(bo);
        ExcelUtil.exportExcel(list, "上下架申请清单", TsShelfApplyVo.class, response);
    }

    /** 申请详情：申请 + 流转日志 + 一期对象快照 */
    @SaCheckPermission(value = {"ts:shelfAudit:query", "ts:shelf:detail"}, mode = SaMode.OR)
    @GetMapping("/{applyId}")
    public R<TsShelfApplyDetailVo> getInfo(@PathVariable Long applyId) {
        return R.ok(applyService.getById(applyId));
    }

    /** 发起上架 / 下架（单个或批量，objIds ≤50），返回申请 ID 列表；编号 SH（资源）/ CP（产品） */
    @SaCheckPermission(value = {"ts:shelf:add", "ts:shelf:batchAdd", "ts:shelf:offline"}, mode = SaMode.OR)
    @Log(title = "上下架申请", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/submit")
    public R<List<Long>> submit(@Validated @RequestBody TsShelfSubmitBo bo) {
        return R.ok(applyService.submit(bo));
    }

    /** 审批通过（单条） */
    @SaCheckPermission("ts:shelfAudit:approve")
    @Log(title = "上下架审批", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/approve")
    public R<Void> approve(@Validated @RequestBody TsShelfAuditBo bo) {
        applyService.approve(bo);
        return R.ok();
    }

    /** 批量通过（applyIds ≤200，任一失败整体回滚），返回成功条数 */
    @SaCheckPermission("ts:shelfAudit:batch")
    @Log(title = "上下架审批", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/batchApprove")
    public R<Integer> batchApprove(@Validated @RequestBody TsShelfAuditBo bo) {
        return R.ok(applyService.batchApprove(bo));
    }

    /** 驳回（意见必填） */
    @SaCheckPermission("ts:shelfAudit:reject")
    @Log(title = "上下架审批", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/reject")
    public R<Void> reject(@Validated @RequestBody TsShelfAuditBo bo) {
        applyService.reject(bo);
        return R.ok();
    }

    /** 撤回（仅本人、待审批） */
    @SaCheckPermission(value = {"ts:shelf:add", "ts:shelfAudit:query"}, mode = SaMode.OR)
    @Log(title = "上下架申请", businessType = BusinessType.UPDATE)
    @PutMapping("/{applyId}/withdraw")
    public R<Void> withdraw(@PathVariable Long applyId) {
        applyService.withdraw(applyId);
        return R.ok();
    }
}
