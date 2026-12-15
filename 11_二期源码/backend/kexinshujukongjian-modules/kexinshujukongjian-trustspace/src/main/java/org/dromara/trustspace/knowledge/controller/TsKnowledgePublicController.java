package org.dromara.trustspace.knowledge.controller;

import cn.dev33.satoken.annotation.SaIgnore;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgePublicVo;
import org.dromara.trustspace.knowledge.service.ITsKnowledgeService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 知识门户公开接口（免登录只读）——供 W2 子空间门户 about 页「政策 / 公告」区块、P08/P09 政策法规页取数
 * <p>
 * 契约（R4 公布即冻结）：
 * <ul>
 *   <li>GET /trustspace/knowledge/public/list?spaceId&amp;category&amp;limit → R&lt;List&lt;TsKnowledgePublicVo&gt;&gt;，仅 PUBLISHED，不含 content，limit 默认 10、上限 20；category=POLICY/NEWS/… 9 栏目之一，空取全部</li>
 *   <li>GET /trustspace/knowledge/public/{id}?spaceId → R&lt;TsKnowledgePublicVo&gt;，含 content / attachments，阅读量 +1 并写 ts_visit_log(KNOWLEDGE, spaceId)</li>
 * </ul>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@SaIgnore
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/knowledge/public")
public class TsKnowledgePublicController extends BaseController {

    private final ITsKnowledgeService service;

    /** 门户公开知识列表（仅 PUBLISHED；不含正文；置顶优先；limit ≤20；category 空取全部） */
    @GetMapping("/list")
    public R<List<TsKnowledgePublicVo>> list(@RequestParam(required = false) Long spaceId,
                                             @RequestParam(required = false) String category,
                                             @RequestParam(required = false, defaultValue = "10") Integer limit) {
        return R.ok(service.publicList(spaceId, category, limit));
    }

    /** 门户公开知识详情（仅 PUBLISHED；含正文 / 附件；阅读量 +1 并写 ts_visit_log KNOWLEDGE） */
    @GetMapping("/{id}")
    public R<TsKnowledgePublicVo> get(@PathVariable @NotNull Long id, @RequestParam(required = false) Long spaceId) {
        return R.ok(service.publicGet(id, spaceId));
    }
}
