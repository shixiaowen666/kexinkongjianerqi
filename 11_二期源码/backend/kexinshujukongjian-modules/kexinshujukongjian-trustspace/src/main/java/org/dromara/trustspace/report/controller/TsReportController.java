package org.dromara.trustspace.report.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaIgnore;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.report.domain.vo.TsReportDownloadVo;
import org.dromara.trustspace.report.domain.vo.TsReportSectionVo;
import org.dromara.trustspace.report.domain.vo.TsReportVo;
import org.dromara.trustspace.report.service.ITsReportService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 报告中心 · 报告（P24）：详情 / 章节在线预览 / 30 分钟临时下载链接 / 文件下载
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/report")
public class TsReportController extends BaseController {

    private final ITsReportService reportService;

    /** 报告详情（含目录结构） */
    @SaCheckPermission("ts:report:preview")
    @GetMapping("/{reportId}")
    public R<TsReportVo> getInfo(@PathVariable Long reportId) {
        return R.ok(reportService.getById(reportId));
    }

    /** 章节列表（在线预览按章节加载） */
    @SaCheckPermission("ts:report:preview")
    @GetMapping("/{reportId}/sections")
    public R<List<TsReportSectionVo>> sections(@PathVariable Long reportId) {
        return R.ok(reportService.sections(reportId));
    }

    /** 签发 30 分钟临时下载链接 */
    @SaCheckPermission("ts:report:download")
    @Log(title = "报告下载", businessType = BusinessType.EXPORT)
    @GetMapping("/{reportId}/downloadUrl")
    public R<TsReportDownloadVo> downloadUrl(@PathVariable Long reportId) {
        return R.ok(reportService.downloadUrl(reportId));
    }

    /** 文件下载（免登录，凭令牌；过期 / 无效 → 403） */
    @SaIgnore
    @GetMapping("/{reportId}/file")
    public void file(@PathVariable Long reportId, @RequestParam(required = false) String token,
                     @RequestParam(required = false, defaultValue = "false") boolean inline, HttpServletResponse response) {
        reportService.download(reportId, token, inline, response);
    }
}
