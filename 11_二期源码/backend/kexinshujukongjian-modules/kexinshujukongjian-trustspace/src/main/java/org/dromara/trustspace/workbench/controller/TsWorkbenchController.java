package org.dromara.trustspace.workbench.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.workbench.domain.vo.EcoWorkbenchVo;
import org.dromara.trustspace.workbench.domain.vo.SpaceWorkbenchVo;
import org.dromara.trustspace.workbench.service.ITsWorkbenchService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * 两端工作台（P01）聚合接口
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/workbench")
public class TsWorkbenchController extends BaseController {

    private final ITsWorkbenchService service;

    /** 行业空间端工作台：空间取 X-Space-Id（或 spaceId 参数）；period=TODAY|7D|30D|CUSTOM（CUSTOM 需 start/end，跨度 ≤365 天） */
    @SaCheckPermission("ts:workbench:list")
    @GetMapping("/space")
    public R<SpaceWorkbenchVo> space(@RequestParam(required = false) Long spaceId,
                                     @RequestParam(required = false, defaultValue = "7D") String period,
                                     @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate start,
                                     @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate end) {
        return R.ok(service.space(SpaceContext.of(spaceId), period, start, end));
    }

    /** 生态管理端工作台：period=7D|30D|90D|YEAR|CUSTOM（CUSTOM 跨度 ≤24 个月）；数据范围按角色自动收敛 */
    @SaCheckPermission("ts:ecoWorkbench:list")
    @GetMapping("/eco")
    public R<EcoWorkbenchVo> eco(@RequestParam(required = false, defaultValue = "30D") String period,
                                 @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate start,
                                 @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate end) {
        return R.ok(service.eco(period, start, end));
    }
}
