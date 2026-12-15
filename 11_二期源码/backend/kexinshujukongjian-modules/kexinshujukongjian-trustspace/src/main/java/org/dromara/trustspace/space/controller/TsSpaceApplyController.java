package org.dromara.trustspace.space.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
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
import org.dromara.trustspace.space.domain.bo.TsSpaceApplyBo;
import org.dromara.trustspace.space.domain.bo.TsSpaceApplyQueryBo;
import org.dromara.trustspace.space.domain.bo.TsSpaceAuditBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceApplyVo;
import org.dromara.trustspace.space.service.ITsSpaceApplyService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 空间创建申请
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/space/apply")
public class TsSpaceApplyController extends BaseController {

    private final ITsSpaceApplyService applyService;

    @SaCheckPermission("ts:spaceApply:query")
    @GetMapping("/list")
    public TableDataInfo<TsSpaceApplyVo> list(TsSpaceApplyQueryBo bo, PageQuery pageQuery) {
        return applyService.page(bo, pageQuery);
    }

    @SaCheckPermission("ts:spaceApply:detail")
    @GetMapping("/{applyId}")
    public R<TsSpaceApplyVo> getInfo(@PathVariable Long applyId) {
        return R.ok(applyService.getById(applyId));
    }

    /** 保存草稿 */
    @SaCheckPermission("ts:spaceApply:edit")
    @Log(title = "空间创建申请", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/draft")
    public R<Long> draft(@Validated(AddGroup.class) @RequestBody TsSpaceApplyBo bo) {
        return R.ok(applyService.saveDraft(bo));
    }

    /** 提交申请 */
    @SaCheckPermission("ts:spaceApply:add")
    @Log(title = "空间创建申请", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/submit")
    public R<Long> submit(@Validated(EditGroup.class) @RequestBody TsSpaceApplyBo bo) {
        return R.ok(applyService.submit(bo));
    }

    /** 审核通过（开通门户 + 运营中心 + 授权 同事务） */
    @SaCheckPermission("ts:spaceApply:approve")
    @Log(title = "空间创建审核", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/approve")
    public R<Void> approve(@Validated @RequestBody TsSpaceAuditBo bo) {
        applyService.approve(bo);
        return R.ok();
    }

    /** 驳回（意见必填） */
    @SaCheckPermission("ts:spaceApply:reject")
    @Log(title = "空间创建审核", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/reject")
    public R<Void> reject(@Validated @RequestBody TsSpaceAuditBo bo) {
        applyService.reject(bo);
        return R.ok();
    }

    /** 撤回（仅本人、待审批） */
    @SaCheckPermission("ts:spaceApply:withdraw")
    @Log(title = "空间创建申请", businessType = BusinessType.UPDATE)
    @PutMapping("/{applyId}/withdraw")
    public R<Void> withdraw(@PathVariable Long applyId) {
        applyService.withdraw(applyId);
        return R.ok();
    }

    /** 删除草稿 */
    @SaCheckPermission("ts:spaceApply:remove")
    @Log(title = "空间创建申请", businessType = BusinessType.DELETE)
    @DeleteMapping("/{applyId}")
    public R<Void> remove(@PathVariable Long applyId) {
        applyService.removeDraft(applyId);
        return R.ok();
    }
}
