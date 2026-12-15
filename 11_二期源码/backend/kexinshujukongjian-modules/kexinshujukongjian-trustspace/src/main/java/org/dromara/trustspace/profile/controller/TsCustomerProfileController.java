package org.dromara.trustspace.profile.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.profile.domain.bo.TsCustomerProfileQueryBo;
import org.dromara.trustspace.profile.domain.vo.TsCustomerProfileRefreshVo;
import org.dromara.trustspace.profile.domain.vo.TsCustomerProfileVo;
import org.dromara.trustspace.profile.service.ITsCustomerProfileService;
import org.springframework.web.bind.annotation.*;

/**
 * 客户需求画像（P05）：列表 / 详情（联系人脱敏，withContacts 留痕）/ 刷新
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/profile")
public class TsCustomerProfileController extends BaseController {

    private final ITsCustomerProfileService profileService;

    /** 画像列表（联系人手机号脱敏） */
    @SaCheckPermission("ts:customerProfile:query")
    @GetMapping("/list")
    public TableDataInfo<TsCustomerProfileVo> list(TsCustomerProfileQueryBo bo, PageQuery pageQuery) {
        return profileService.page(bo, pageQuery);
    }

    /** 画像详情（withContacts=true 返回完整手机号并写敏感查看留痕） */
    @SaCheckPermission("ts:customerProfile:detail")
    @GetMapping("/{profileId}")
    public R<TsCustomerProfileVo> getInfo(@PathVariable Long profileId, @RequestParam(required = false, defaultValue = "false") boolean withContacts) {
        return R.ok(profileService.getById(profileId, withContacts));
    }

    /** 手动刷新全部画像（同定时任务 01:10） */
    @SaCheckPermission("ts:customerProfile:refresh")
    @Log(title = "客户画像刷新", businessType = BusinessType.UPDATE)
    @RepeatSubmit(interval = 10000)
    @PostMapping("/refresh")
    public R<TsCustomerProfileRefreshVo> refresh() {
        return R.ok(profileService.refresh());
    }
}
