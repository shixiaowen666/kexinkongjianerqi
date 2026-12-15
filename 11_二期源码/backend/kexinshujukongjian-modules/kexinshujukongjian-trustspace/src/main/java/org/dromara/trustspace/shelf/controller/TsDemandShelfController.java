package org.dromara.trustspace.shelf.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.shelf.domain.bo.TsDemandShelfAuditBo;
import org.dromara.trustspace.shelf.domain.bo.TsDemandShelfQueryBo;
import org.dromara.trustspace.shelf.domain.vo.TsDemandShelfVo;
import org.dromara.trustspace.shelf.service.ITsDemandShelfService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 需求超市上架审核（P06 需求页签；与 W4 共用表 ts_demand_shelf，W1 只做审核侧）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/shelf/demand")
public class TsDemandShelfController extends BaseController {

    private final ITsDemandShelfService demandShelfService;

    /** 需求审核队列：auditStatusList=PENDING,APPROVED,REJECTED；shelfStatusList=AUDITING,ON,OFF,EXPIRED */
    @SaCheckPermission("ts:shelfAudit:demandQuery")
    @GetMapping("/list")
    public TableDataInfo<TsDemandShelfVo> list(TsDemandShelfQueryBo bo, PageQuery pageQuery) {
        return demandShelfService.page(bo, pageQuery);
    }

    @SaCheckPermission("ts:shelfAudit:demandQuery")
    @GetMapping("/{shelfId}")
    public R<TsDemandShelfVo> getInfo(@PathVariable Long shelfId) {
        return R.ok(demandShelfService.getById(shelfId));
    }

    /** 审核通过需求上架（shelf=ON，publish_time=now） */
    @SaCheckPermission("ts:shelfAudit:demandApprove")
    @Log(title = "需求上架审核", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/approve")
    public R<Void> approve(@Validated @RequestBody TsDemandShelfAuditBo bo) {
        demandShelfService.approve(bo);
        return R.ok();
    }

    /** 驳回需求上架（意见必填） */
    @SaCheckPermission("ts:shelfAudit:demandReject")
    @Log(title = "需求上架审核", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/reject")
    public R<Void> reject(@Validated @RequestBody TsDemandShelfAuditBo bo) {
        demandShelfService.reject(bo);
        return R.ok();
    }

    /** 下架在架需求 */
    @SaCheckPermission("ts:shelfAudit:demandOffline")
    @Log(title = "需求上架审核", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/{shelfId}/offline")
    public R<Void> offline(@PathVariable Long shelfId, @RequestParam(required = false) String reason) {
        demandShelfService.offline(shelfId, reason);
        return R.ok();
    }
}
