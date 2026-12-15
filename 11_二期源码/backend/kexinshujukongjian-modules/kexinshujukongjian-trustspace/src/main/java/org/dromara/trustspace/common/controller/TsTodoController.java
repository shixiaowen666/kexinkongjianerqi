package org.dromara.trustspace.common.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.common.domain.vo.TsTodoVo;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.SpaceContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

/**
 * 通用待办查询（两端工作台 / 顶栏角标）。办结由各业务审批接口内部调用 TodoService.done，不开放手工办结。
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/todo")
public class TsTodoController extends BaseController {

    private final TodoService todoService;

    /** 我的待办：endType=SPACE|ECO（空=全部）；SPACE 端默认按 X-Space-Id 过滤；limit ≤100 */
    @SaCheckLogin
    @GetMapping("/list")
    public R<List<TsTodoVo>> list(@RequestParam(required = false) String endType,
                                  @RequestParam(required = false) Long spaceId,
                                  @RequestParam(required = false, defaultValue = "20") Integer limit) {
        Long sid = "SPACE".equalsIgnoreCase(endType) ? SpaceContext.of(spaceId) : spaceId;
        List<TsTodoVo> list = todoService.listMine(endType, sid, Math.min(limit == null ? 20 : limit, 100)).stream()
            .map(t -> MapstructUtils.convert(t, TsTodoVo.class)).collect(Collectors.toList());
        return R.ok(list);
    }

    /** 我的待办数（顶栏角标） */
    @SaCheckLogin
    @GetMapping("/count")
    public R<Long> count(@RequestParam(required = false) String endType, @RequestParam(required = false) Long spaceId) {
        Long sid = "SPACE".equalsIgnoreCase(endType) ? SpaceContext.of(spaceId) : spaceId;
        return R.ok(todoService.countMine(endType, sid));
    }
}
