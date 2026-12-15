package org.dromara.trustspace.portal.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.demand.domain.bo.TsDemandBo;
import org.dromara.trustspace.demand.domain.vo.TsDemandMineVo;
import org.dromara.trustspace.demand.service.ITsDemandService;
import org.dromara.trustspace.portal.service.support.PortalSupport;
import org.dromara.trustspace.space.domain.TsSpace;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 子空间门户「发布需求」（F-15 / Q-F15：必须登录；字段同生态端需求录入；发布后自动申请上架需求超市 → 管理员 P07 审核）
 * <p>
 * 契约（R7 冻结）：
 * <ul>
 *   <li>POST /trustspace/portal/{slug}/demand/publish  body=TsDemandBo（spaceId 由 slug 决定，忽略入参）→ R&lt;Long demandId&gt;；需登录（任意账号，含 ts_portal_user）</li>
 *   <li>GET  /trustspace/portal/{slug}/demand/mine → R&lt;List&lt;TsDemandMineVo&gt;&gt;：本人在该空间发布的需求 + 超市审核 / 上架状态</li>
 * </ul>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@SaCheckLogin
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/portal/{slug}/demand")
public class TsPortalDemandController extends BaseController {

    private final ITsDemandService demandService;
    private final PortalSupport support;

    /** 发布需求（登录）：创建 PORTAL 来源需求 + 申请上架本空间需求超市（AUDITING，待管理员审核） */
    @Log(title = "门户发布需求", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/publish")
    public R<Long> publish(@PathVariable String slug, @Validated(AddGroup.class) @RequestBody TsDemandBo bo) {
        TsSpace space = support.resolve(slug);
        bo.setSpaceId(space.getSpaceId());
        bo.setSaveAsDraft(false);
        return R.ok("需求已提交，审核通过后将在需求大厅展示", demandService.portalPublish(bo));
    }

    /** 我发布的需求（登录） */
    @GetMapping("/mine")
    public R<List<TsDemandMineVo>> mine(@PathVariable String slug) {
        TsSpace space = support.resolve(slug);
        return R.ok(demandService.portalMine(space.getSpaceId()));
    }
}
