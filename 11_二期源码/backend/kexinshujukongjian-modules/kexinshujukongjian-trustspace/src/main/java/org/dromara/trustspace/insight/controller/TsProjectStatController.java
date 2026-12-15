package org.dromara.trustspace.insight.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.insight.domain.bo.TsProjectStatQueryBo;
import org.dromara.trustspace.insight.domain.vo.TsProjectStatDrillVo;
import org.dromara.trustspace.insight.domain.vo.TsProjectStatOverviewVo;
import org.dromara.trustspace.insight.domain.vo.TsProjectStatRowVo;
import org.dromara.trustspace.insight.service.TsProjectStatService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 项目统计（P16 菜单 3307）：总览 / 四维下钻 / 延期风险清单 / Excel 导出
 * <p>
 * 与 W5 的 /trustspace/project/** 同前缀不同控制器（/trustspace/project/stat/**），只读 ts_project；
 * 延期口径见 TsProjectStatService.DELAY_RULE（已与 W5 R4 定稿口径对齐）。
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/project/stat")
public class TsProjectStatController extends BaseController {

    private final TsProjectStatService statService;

    /** 总览：项目数 / 合同金额 / 按时交付率 / 伙伴贡献 / 延期 & 风险 / 状态分布 / 按期率趋势 */
    @SaCheckPermission("ts:projectStat:query")
    @GetMapping("/overview")
    public R<TsProjectStatOverviewVo> overview(TsProjectStatQueryBo bo) {
        return R.ok(statService.overview(bo));
    }

    /** 下钻（dim=INDUSTRY / REGION / PARTNER / TIME） */
    @SaCheckPermission("ts:projectStat:drill")
    @GetMapping("/drill")
    public R<List<TsProjectStatDrillVo>> drill(TsProjectStatQueryBo bo) {
        return R.ok(statService.drill(bo));
    }

    /** 延期与风险项目清单（riskType=DELAYED / RISK / ALL） */
    @SaCheckPermission("ts:projectStat:query")
    @GetMapping("/risk")
    public R<List<TsProjectStatRowVo>> risk(TsProjectStatQueryBo bo) {
        return R.ok(statService.risk(bo));
    }

    /** 导出 Excel（按当前筛选条件） */
    @SaCheckPermission("ts:projectStat:export")
    @Log(title = "项目统计", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsProjectStatQueryBo bo, HttpServletResponse response) {
        List<TsProjectStatRowVo> list = statService.listForExport(bo);
        ExcelUtil.exportExcel(list, "项目统计清单", TsProjectStatRowVo.class, response);
    }
}
