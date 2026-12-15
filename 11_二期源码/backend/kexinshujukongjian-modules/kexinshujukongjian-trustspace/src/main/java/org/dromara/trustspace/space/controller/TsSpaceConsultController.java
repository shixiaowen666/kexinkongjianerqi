package org.dromara.trustspace.space.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.space.domain.bo.TsSpaceConsultQueryBo;
import org.dromara.trustspace.space.domain.bo.TsSpaceConsultReplyBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceConsultVo;
import org.dromara.trustspace.space.service.ITsSpaceConsultService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 子空间运营中心：门户咨询 / 订购意向（P05 页签；台账 W2-R4-6）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/space/consult")
public class TsSpaceConsultController extends BaseController {

    private final ITsSpaceConsultService consultService;

    /** 分页列表：spaceId（缺省 X-Space-Id）/ consultType / status / objType / keyword；排序白名单 createTime / replyTime / status；联系人脱敏 */
    @SaCheckPermission("ts:opCenter:consult")
    @GetMapping("/list")
    public TableDataInfo<TsSpaceConsultVo> list(TsSpaceConsultQueryBo bo, PageQuery pageQuery) {
        return consultService.page(bo, pageQuery);
    }

    /** 回复（仅 PENDING）：写 reply_content / reply_time，status → REPLIED */
    @SaCheckPermission("ts:opCenter:consult")
    @Log(title = "门户咨询", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/{consultId}/reply")
    public R<Void> reply(@PathVariable Long consultId, @Validated @RequestBody TsSpaceConsultReplyBo bo) {
        consultService.reply(consultId, bo.getReplyContent());
        return R.ok();
    }
}
