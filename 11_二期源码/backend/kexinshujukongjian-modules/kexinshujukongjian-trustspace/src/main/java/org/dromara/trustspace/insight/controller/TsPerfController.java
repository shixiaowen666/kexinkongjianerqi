package org.dromara.trustspace.insight.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.insight.domain.bo.TsPerfQueryBo;
import org.dromara.trustspace.insight.domain.vo.TsPerfBoardVo;
import org.dromara.trustspace.insight.domain.vo.TsPerfRowVo;
import org.dromara.trustspace.insight.service.TsPerfService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 业绩分析（P12 菜单 3303）/ 多维分析看板（P13 菜单 3304）：只读 ts_clue / ts_opportunity / ts_project
 * <p>
 * 数据范围 ALL / DEPT / SELF 按角色收敛（与 workbench 一致）；period 复用 PeriodRange（THIS_MONTH 默认）。
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/perf")
public class TsPerfController extends BaseController {

    private final TsPerfService perfService;

    /** 团队业绩排行（按部门） */
    @SaCheckPermission("ts:performance:query")
    @GetMapping("/team")
    public R<List<TsPerfRowVo>> team(TsPerfQueryBo bo) {
        return R.ok(perfService.team(bo));
    }

    /** 渠道分析（按线索来源） */
    @SaCheckPermission("ts:performance:query")
    @GetMapping("/channel")
    public R<List<TsPerfRowVo>> channel(TsPerfQueryBo bo) {
        return R.ok(perfService.channel(bo));
    }

    /** 导出业绩表（tab=team / channel；Excel，5000 行守卫） */
    @SaCheckPermission("ts:performance:export")
    @Log(title = "业绩分析", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsPerfQueryBo bo, @RequestParam(required = false, defaultValue = "team") String tab, HttpServletResponse response) {
        List<TsPerfRowVo> list = perfService.listForExport(bo, tab);
        ExcelUtil.exportExcel(list, "channel".equalsIgnoreCase(tab) ? "渠道分析" : "团队业绩", TsPerfRowVo.class, response);
    }

    /** 多维看板（dim=INDUSTRY / REGION / STAGE / OWNER） */
    @SaCheckPermission("ts:crmDashboard:query")
    @GetMapping("/board")
    public R<TsPerfBoardVo> board(TsPerfQueryBo bo) {
        return R.ok(perfService.board(bo));
    }
}
