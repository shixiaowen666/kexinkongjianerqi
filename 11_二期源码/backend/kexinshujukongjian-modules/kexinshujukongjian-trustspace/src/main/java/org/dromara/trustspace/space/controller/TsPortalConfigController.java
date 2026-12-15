package org.dromara.trustspace.space.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.space.domain.bo.TsPortalConfigBo;
import org.dromara.trustspace.space.domain.vo.TsPortalConfigVo;
import org.dromara.trustspace.space.service.ITsPortalConfigService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 子空间门户配置（P04）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/space/portal")
public class TsPortalConfigController extends BaseController {

    private final ITsPortalConfigService portalConfigService;

    /** 门户配置（配置 + Banner + 推荐伙伴一体）；未初始化时按模板默认值回显 */
    @SaCheckPermission("ts:portalConfig:query")
    @GetMapping("/{spaceId}")
    public R<TsPortalConfigVo> get(@PathVariable Long spaceId) {
        return R.ok(portalConfigService.get(spaceId));
    }

    /** 保存门户配置（保存即生效；Banner ≤5 / 推荐 ≤6 全量替换；停用空间只读） */
    @SaCheckPermission("ts:portalConfig:edit")
    @Log(title = "门户配置", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/{spaceId}")
    public R<Void> save(@PathVariable Long spaceId, @Validated @RequestBody TsPortalConfigBo bo) {
        portalConfigService.save(spaceId, bo);
        return R.ok();
    }

    /** 发布（刷新发布时间，标记门户建设完成） */
    @SaCheckPermission("ts:portalConfig:edit")
    @Log(title = "门户配置", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/{spaceId}/publish")
    public R<Void> publish(@PathVariable Long spaceId) {
        portalConfigService.publish(spaceId);
        return R.ok();
    }
}
