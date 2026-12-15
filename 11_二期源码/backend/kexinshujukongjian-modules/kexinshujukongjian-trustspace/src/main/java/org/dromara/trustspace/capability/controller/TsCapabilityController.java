package org.dromara.trustspace.capability.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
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
import org.dromara.trustspace.capability.domain.bo.TsCapabilityBo;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityQueryBo;
import org.dromara.trustspace.capability.domain.vo.TsCapabilityVo;
import org.dromara.trustspace.capability.service.ITsCapabilityService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 生态能力目录（P17）：list / {id} 登录即可读（W4 支撑模块复用）；add / edit / toggle 需权限
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/capability")
public class TsCapabilityController extends BaseController {

    private final ITsCapabilityService capabilityService;

    /** 能力目录：capSource=INTERNAL|PARTNER；capabilityTypes 逗号分隔；sceneTag 包含；status 0/1；spaceId=0 不按空间过滤 */
    @SaCheckLogin
    @GetMapping("/list")
    public TableDataInfo<TsCapabilityVo> list(TsCapabilityQueryBo bo, PageQuery pageQuery) {
        return capabilityService.page(bo, pageQuery);
    }

    @SaCheckLogin
    @GetMapping("/{capabilityId}")
    public R<TsCapabilityVo> getInfo(@PathVariable Long capabilityId) {
        return R.ok(capabilityService.getById(capabilityId));
    }

    /** 登记能力（NL 编号） */
    @SaCheckPermission("ts:ecoCapability:add")
    @Log(title = "能力登记", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/add")
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsCapabilityBo bo) {
        return R.ok(capabilityService.add(bo));
    }

    @SaCheckPermission("ts:ecoCapability:edit")
    @Log(title = "能力编辑", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/edit")
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsCapabilityBo bo) {
        capabilityService.edit(bo);
        return R.ok();
    }

    /** 启用 / 停用：enable=true 启用 */
    @SaCheckPermission("ts:ecoCapability:toggle")
    @Log(title = "能力启停", businessType = BusinessType.UPDATE)
    @PutMapping("/{capabilityId}/toggle")
    public R<Void> toggle(@PathVariable Long capabilityId, @RequestParam boolean enable) {
        capabilityService.toggle(capabilityId, enable);
        return R.ok();
    }

    /** 停用（契约别名：/{id}/disable） */
    @SaCheckPermission("ts:ecoCapability:toggle")
    @Log(title = "能力停用", businessType = BusinessType.UPDATE)
    @PutMapping("/{capabilityId}/disable")
    public R<Void> disable(@PathVariable Long capabilityId) {
        capabilityService.toggle(capabilityId, false);
        return R.ok();
    }
}
