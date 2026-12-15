package org.dromara.trustspace.space.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.space.domain.bo.TsSpaceMemberBo;
import org.dromara.trustspace.space.domain.vo.TsOpCenterOverviewVo;
import org.dromara.trustspace.space.domain.vo.TsSpaceMemberVo;
import org.dromara.trustspace.space.service.ITsSpaceMemberService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 子空间运营中心：成员管理 + 概览卡（P05）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/space")
public class TsSpaceMemberController extends BaseController {

    private final ITsSpaceMemberService memberService;

    /** 运营中心概览卡（成员 / 资源 / 产品 / 伙伴 / 需求 / 待审批 / 我的待办）；空间取 X-Space-Id 或 spaceId */
    @SaCheckPermission("ts:opCenter:query")
    @GetMapping("/opcenter/overview")
    public R<TsOpCenterOverviewVo> overview(@RequestParam(required = false) Long spaceId) {
        return R.ok(memberService.overview(SpaceContext.of(spaceId)));
    }

    /** 成员列表（不分页）；keyword 按姓名右模糊；memberRole=SPACE_ADMIN|OPERATOR|VIEWER */
    @SaCheckPermission("ts:opCenter:query")
    @GetMapping("/member/list")
    public R<List<TsSpaceMemberVo>> list(@RequestParam(required = false) Long spaceId,
                                         @RequestParam(required = false) String keyword,
                                         @RequestParam(required = false) String memberRole) {
        return R.ok(memberService.list(SpaceContext.of(spaceId), keyword, memberRole));
    }

    /** 新增成员（SPACE_ADMIN 自动授予 RuoYi 角色 11） */
    @SaCheckPermission("ts:opCenter:member")
    @Log(title = "空间成员", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/member/add")
    public R<Long> add(@Validated @RequestBody TsSpaceMemberBo bo) {
        bo.setSpaceId(SpaceContext.of(bo.getSpaceId()));
        return R.ok(memberService.add(bo));
    }

    /** 停用 / 启用成员 */
    @SaCheckPermission("ts:opCenter:member")
    @Log(title = "空间成员", businessType = BusinessType.UPDATE)
    @PutMapping("/member/{memberId}/toggle")
    public R<Void> toggle(@PathVariable Long memberId, @RequestParam boolean enable) {
        memberService.toggle(memberId, enable);
        return R.ok();
    }

    /** 移除成员（空间负责人不可移除） */
    @SaCheckPermission("ts:opCenter:member")
    @Log(title = "空间成员", businessType = BusinessType.DELETE)
    @DeleteMapping("/member/remove/{memberId}")
    public R<Void> remove(@PathVariable Long memberId) {
        memberService.remove(memberId);
        return R.ok();
    }
}
