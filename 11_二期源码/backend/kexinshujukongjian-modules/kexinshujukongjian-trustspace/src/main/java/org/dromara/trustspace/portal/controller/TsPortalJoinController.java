package org.dromara.trustspace.portal.controller;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.portal.domain.bo.TsPortalJoinBo;
import org.dromara.trustspace.portal.domain.vo.TsPortalJoinVo;
import org.dromara.trustspace.portal.service.ITsPortalJoinService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 门户入驻申请（登录即可；写 ts_partner_apply PENDING → W3 入驻审核队列可见）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/portal/join")
public class TsPortalJoinController extends BaseController {

    private final ITsPortalJoinService service;

    /** 提交入驻申请（4 步表单一次提交；营业执照必传；同主体同空间待审中不可重复） */
    @Log(title = "门户入驻申请", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/submit")
    public R<Long> submit(@Validated @RequestBody TsPortalJoinBo bo) {
        return R.ok("入驻申请已提交，请等待审核", service.submit(bo));
    }

    /** 本人在该空间的入驻申请记录 */
    @GetMapping("/mine")
    public R<List<TsPortalJoinVo>> mine(@RequestParam String slug) {
        return R.ok(service.mine(slug));
    }
}
