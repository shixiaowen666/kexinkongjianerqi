package org.dromara.trustspace.message.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.message.domain.bo.TsMessagePublishBo;
import org.dromara.trustspace.message.domain.bo.TsMessageQueryBo;
import org.dromara.trustspace.message.domain.vo.TsMessageVo;
import org.dromara.trustspace.message.service.ITsMessageService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * 消息中心（P19）：收件箱 / 已读 / 全部已读 / 未读数（顶栏角标） / 发布通知
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/message")
public class TsMessageController extends BaseController {

    private final ITsMessageService messageService;

    /** 收件箱：unreadOnly=true 仅未读；sentByMe=true 我发布的 */
    @SaCheckPermission("ts:message:query")
    @GetMapping("/list")
    public TableDataInfo<TsMessageVo> list(TsMessageQueryBo bo, PageQuery pageQuery) {
        return messageService.page(bo, pageQuery);
    }

    @SaCheckPermission("ts:message:query")
    @GetMapping("/{messageId}")
    public R<TsMessageVo> getInfo(@PathVariable Long messageId) {
        return R.ok(messageService.getById(messageId));
    }

    /** 标记已读 */
    @SaCheckPermission("ts:message:read")
    @PutMapping("/{messageId}/read")
    public R<Void> read(@PathVariable Long messageId) {
        messageService.read(messageId);
        return R.ok();
    }

    /** 全部已读，返回本次置读条数 */
    @SaCheckPermission("ts:message:read")
    @PutMapping("/readAll")
    public R<Integer> readAll() {
        return R.ok(messageService.readAll());
    }

    /** 未读数（顶栏角标，登录即可） */
    @SaCheckLogin
    @GetMapping("/unreadCount")
    public R<Long> unreadCount() {
        return R.ok(messageService.unreadCount());
    }

    /** 发布通知（USER / ROLE / SPACE / ALL） */
    @SaCheckPermission("ts:message:publish")
    @Log(title = "消息发布", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/publish")
    public R<Long> publish(@Validated @RequestBody TsMessagePublishBo bo) {
        return R.ok(messageService.publish(bo));
    }
}
