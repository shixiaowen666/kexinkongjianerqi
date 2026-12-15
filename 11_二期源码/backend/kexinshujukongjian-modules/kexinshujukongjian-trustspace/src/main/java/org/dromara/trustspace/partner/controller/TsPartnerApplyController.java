package org.dromara.trustspace.partner.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.partner.domain.bo.TsPartnerApplyBo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerApplyQueryBo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerAuditBo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerApplyVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerQualificationVo;
import org.dromara.trustspace.partner.service.ITsPartnerApplyService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 入驻与资质审核（P14 审核队列 / P15 入驻申请表代填）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/partner/apply")
public class TsPartnerApplyController extends BaseController {

    private final ITsPartnerApplyService applyService;

    /** 申请队列：渠道 joinChannels / 状态 auditStatusList / 身份 applyRoles 逗号分隔；mineOnly 仅本人代填 */
    @SaCheckPermission("ts:partnerApply:query")
    @GetMapping("/list")
    public TableDataInfo<TsPartnerApplyVo> list(TsPartnerApplyQueryBo bo, PageQuery pageQuery) {
        return applyService.page(bo, pageQuery);
    }

    @SaCheckPermission("ts:partnerApply:detail")
    @GetMapping("/{applyId}")
    public R<TsPartnerApplyVo> getInfo(@PathVariable Long applyId) {
        return R.ok(applyService.getById(applyId));
    }

    /** 资质材料（预览留痕 ENTER_PREVIEW） */
    @SaCheckPermission("ts:partnerApply:viewQual")
    @GetMapping("/{applyId}/qualifications")
    public R<List<TsPartnerQualificationVo>> qualifications(@PathVariable Long applyId) {
        return R.ok(applyService.qualifications(applyId));
    }

    /** 打包下载全部资质附件（zip，留痕 DOWNLOAD） */
    @SaCheckPermission("ts:partnerApply:downloadQual")
    @Log(title = "入驻资质下载", businessType = BusinessType.EXPORT)
    @GetMapping("/{applyId}/download")
    public void download(@PathVariable Long applyId, HttpServletResponse response) {
        applyService.download(applyId, response);
    }

    /** 代填保存为待提交（UNSUBMITTED；表结构要求主体信息全部必填，仅资质 / 唯一性校验推迟到提交） */
    @SaCheckPermission("ts:partnerApply:add")
    @Log(title = "入驻申请代填", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/save")
    public R<Long> save(@Validated(EditGroup.class) @RequestBody TsPartnerApplyBo bo) {
        return R.ok(applyService.save(bo));
    }

    /** 代填并提交审核（PENDING） */
    @SaCheckPermission("ts:partnerApply:add")
    @Log(title = "入驻申请代填", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/submit")
    public R<Long> submit(@Validated(EditGroup.class) @RequestBody TsPartnerApplyBo bo) {
        return R.ok(applyService.submit(bo));
    }

    /** 审核通过：建伙伴档案 + 资质回填 + 绑定账号授角色 + 待办办结 + 消息，返回 partnerId */
    @SaCheckPermission("ts:partnerApply:approve")
    @Log(title = "入驻审核", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/approve")
    public R<Long> approve(@Validated @RequestBody TsPartnerAuditBo bo) {
        return R.ok(applyService.approve(bo));
    }

    /** 驳回（意见必填） */
    @SaCheckPermission("ts:partnerApply:reject")
    @Log(title = "入驻审核", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/reject")
    public R<Void> reject(@Validated @RequestBody TsPartnerAuditBo bo) {
        applyService.reject(bo);
        return R.ok();
    }

    /** 删除待提交 / 已驳回的申请 */
    @SaCheckPermission("ts:partnerApply:add")
    @Log(title = "入驻申请代填", businessType = BusinessType.DELETE)
    @DeleteMapping("/{applyId}")
    public R<Void> remove(@PathVariable Long applyId) {
        applyService.remove(applyId);
        return R.ok();
    }
}
