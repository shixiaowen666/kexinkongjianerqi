package org.dromara.trustspace.report.service.support;

import cn.dev33.satoken.context.mock.SaTokenContextMockUtil;
import cn.dev33.satoken.stp.StpUtil;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.message.enums.MsgTypeEnum;
import org.dromara.trustspace.message.service.ITsMessageService;
import org.dromara.trustspace.report.domain.TsReport;
import org.dromara.trustspace.report.domain.TsReportSection;
import org.dromara.trustspace.report.domain.TsReportTask;
import org.dromara.trustspace.report.enums.ReportTaskStatusEnum;
import org.dromara.trustspace.report.mapper.TsReportMapper;
import org.dromara.trustspace.report.mapper.TsReportSectionMapper;
import org.dromara.trustspace.report.mapper.TsReportTaskMapper;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.io.File;
import java.nio.file.Files;
import java.time.LocalDate;
import java.util.*;

/**
 * 报告异步生成器：QUEUED → RUNNING → SUCCESS / FAILED；进度按章节推进；产出 PDF（openhtmltopdf，字体缺失回退 SimplePdfWriter）→ 文件存储 → 通知收件人
 * <p>
 * 说明：运行在 Spring 异步线程池（application.yml spring.task.execution）。章节指标取自 W6 ITsStatService（按登录态收敛空间范围），
 * 因此异步线程内以操作人的 Sa-Token 令牌挂载 Mock 上下文（SaTokenContextMockUtil + setTokenValueToStorage），数据范围与操作人在 P21–P23 页面所见一致。
 * 版本：v2.0.0-m2  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ReportGenerator {

    public static final String ROUTE = "/space-admin/analysis/report";
    private static final String CANCEL_REASON = "用户取消";

    private final TsReportTaskMapper taskMapper;
    private final TsReportMapper reportMapper;
    private final TsReportSectionMapper sectionMapper;
    private final ReportSectionBuilder sectionBuilder;
    private final ReportPdfRenderer pdfRenderer;
    private final ReportDocxRenderer docxRenderer;
    private final ReportFileStore fileStore;
    private final ITsSpaceService spaceService;
    private final ITsMessageService messageService;
    private final TodoService todoService;
    private final JdbcTemplate jdbc;

    @Async
    public void generateAsync(Long taskId, Long operatorId, String operatorName, String token) {
        generate(taskId, operatorId, operatorName, token);
    }

    /** 同步生成（供异步入口与测试调用）：在操作人令牌的 Mock 上下文中执行 */
    public void generate(Long taskId, Long operatorId, String operatorName, String token) {
        SaTokenContextMockUtil.setMockContext();
        try {
            if (StringUtils.isNotBlank(token)) {
                StpUtil.setTokenValueToStorage(token);
            }
            doGenerate(taskId, operatorId, operatorName);
        } finally {
            SaTokenContextMockUtil.clearContext();
        }
    }

    private void doGenerate(Long taskId, Long operatorId, String operatorName) {
        TsReportTask task = taskMapper.selectById(taskId);
        if (task == null) {
            return;
        }
        if (!ReportTaskStatusEnum.QUEUED.getCode().equals(task.getTaskStatus())) {
            log.info("[W7] 报告任务 {} 状态 {} 非 QUEUED，跳过", task.getTaskNo(), task.getTaskStatus());
            return;
        }
        // 1) RUNNING
        TsReportTask upd = new TsReportTask();
        upd.setTaskId(taskId);
        upd.setTaskStatus(ReportTaskStatusEnum.RUNNING.getCode());
        upd.setProgress(1);
        upd.setStartTime(new Date());
        upd.setEndTime(null);
        upd.setFailReason(null);
        taskMapper.updateById(upd);

        // 本轮次号 = retry_count 快照：取消后立即重试会开启新线程，旧线程凭此感知并退出，避免两线程并行产出
        final int runNo = task.getRetryCount() == null ? 0 : task.getRetryCount();
        Long reportId = null;
        try {
            List<String> codes = Arrays.stream(task.getSections().split(",")).map(String::trim).filter(StringUtils::isNotBlank).toList();
            LocalDate[] range = ReportTemplateRegistry.parsePeriod(task.getTemplateCode(), task.getPeriodValue());
            String scopeName = "全部空间";
            Long spaceId = null;
            if (ReportTemplateRegistry.SCOPE_SPACE.equals(task.getSpaceScope())) {
                TsSpace space = spaceService.getEntity(task.getSpaceId());
                if (space == null) {
                    throw new IllegalStateException("指定的子空间不存在");
                }
                scopeName = space.getSpaceName();
                spaceId = space.getSpaceId();
            }
            // 2) 报告壳
            TsReport report = new TsReport();
            report.setTaskId(taskId);
            report.setReportTitle(task.getReportTitle());
            report.setTemplateCode(task.getTemplateCode());
            report.setPeriodValue(task.getPeriodValue());
            report.setSpaceScope(task.getSpaceScope());
            report.setSpaceId(task.getSpaceId());
            report.setExportFormat(task.getExportFormat());
            report.setGenerateUserId(operatorId);
            report.setGenerateUserName(operatorName);
            report.setGenerateTime(new Date());
            report.setDelFlag(TsConstants.DEL_NORMAL);
            reportMapper.insert(report);
            reportId = report.getReportId();

            // 3) 逐章节生成（每章后检查是否被取消）
            ReportSectionBuilder.Ctx ctx = ReportSectionBuilder.Ctx.of(spaceId, scopeName, range[0], range[1]);
            List<Map<String, Object>> structure = new ArrayList<>();
            List<ReportPdfRenderer.Section> pdfSections = new ArrayList<>();
            for (int i = 0; i < codes.size(); i++) {
                ensureRunning(taskId, runNo);
                ReportSectionBuilder.Built b = sectionBuilder.build(codes.get(i), ctx);
                TsReportSection sec = new TsReportSection();
                sec.setReportId(reportId);
                sec.setSectionCode(b.code());
                sec.setTitle(b.title());
                sec.setSortNo(i);
                sec.setContentHtml(b.html());
                sec.setChartJson(b.chartJson());
                sec.setMetricsJson(b.metricsJson());
                sectionMapper.insert(sec);
                Map<String, Object> st = new LinkedHashMap<>();
                st.put("code", b.code());
                st.put("title", b.title());
                st.put("sectionId", sec.getSectionId());
                structure.add(st);
                pdfSections.add(new ReportPdfRenderer.Section(b.code(), b.title(), b.html(), b.chartJson()));
                progress(taskId, (int) Math.floor(5 + 80.0 * (i + 1) / codes.size()), runNo);
            }

            // 4) 产出文件：openhtmltopdf（页眉 / 页脚 / 目录 / 图表 PNG）；CJK 字体不可用或渲染异常时回退零依赖 SimplePdfWriter
            ensureRunning(taskId, runNo);
            String period = "统计周期：" + range[0] + " 至 " + range[1];
            String meta = "生成人：" + (operatorName == null ? "系统" : operatorName) + "　生成时间：" + new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm").format(new Date());
            byte[] pdfBytes;
            int pageCount;
            boolean docx = isDocx(task.getExportFormat());
            if (docx) {
                ReportDocxRenderer.Result d = docxRenderer.render(task.getReportTitle(), scopeName, period, meta, pdfSections, true);
                pdfBytes = d.bytes();
                pageCount = d.pageCount();
            } else if (pdfRenderer.available()) {
                try {
                    ReportPdfRenderer.Result pdf = pdfRenderer.render(task.getReportTitle(), scopeName, period, meta, pdfSections, true);
                    pdfBytes = pdf.bytes();
                    pageCount = pdf.pageCount();
                } catch (Exception e) {
                    log.warn("[W7] openhtmltopdf 渲染失败，回退 SimplePdfWriter task={}", task.getTaskNo(), e);
                    SimplePdfWriter.Result pdf = simple(task.getReportTitle(), period + "　范围：" + scopeName + "　" + meta, pdfSections);
                    pdfBytes = pdf.bytes();
                    pageCount = pdf.pageCount();
                }
            } else {
                log.warn("[W7] CJK 字体不可用，使用 SimplePdfWriter 兜底 task={}", task.getTaskNo());
                SimplePdfWriter.Result pdf = simple(task.getReportTitle(), period + "　范围：" + scopeName + "　" + meta, pdfSections);
                pdfBytes = pdf.bytes();
                pageCount = pdf.pageCount();
            }
            progress(taskId, 92, runNo);
            File tmp = Files.createTempFile("ts-report-", docx ? ".docx" : ".pdf").toFile();
            Files.write(tmp.toPath(), pdfBytes);
            ReportFileStore.Stored stored;
            try {
                stored = fileStore.save(tmp, fileName(reportId, task.getExportFormat()));
            } finally {
                Files.deleteIfExists(tmp.toPath());
            }
            TsReport ru = new TsReport();
            ru.setReportId(reportId);
            ru.setOssId(stored.ossId());
            ru.setFileSize(stored.fileSize());
            ru.setPageCount(pageCount);
            ru.setStructureJson(JsonUtils.toJsonString(structure));
            reportMapper.updateById(ru);

            // 5) SUCCESS
            TsReportTask done = new TsReportTask();
            done.setTaskId(taskId);
            done.setTaskStatus(ReportTaskStatusEnum.SUCCESS.getCode());
            done.setProgress(100);
            done.setReportId(reportId);
            done.setEndTime(new Date());
            done.setFailReason(null);
            int n = taskMapper.update(done, Wrappers.<TsReportTask>lambdaUpdate().eq(TsReportTask::getTaskId, taskId)
                .eq(TsReportTask::getTaskStatus, ReportTaskStatusEnum.RUNNING.getCode()).eq(TsReportTask::getRetryCount, runNo));
            if (n == 0) {
                throw new CanceledException();
            }
            todoService.done(TsConstants.TodoBiz.REPORT, taskId);
            notify(task, operatorId, true, null);
            log.info("[W7] 报告任务 {} 生成成功 reportId={} pages={} renderer={}", task.getTaskNo(), reportId, pageCount,
                docx ? "docx/poi" : pdfRenderer.available() ? "openhtmltopdf/" + pdfRenderer.fontSource() : "SimplePdfWriter");
        } catch (CanceledException ce) {
            cleanup(reportId);
            log.info("[W7] 报告任务 {} 已被取消", task.getTaskNo());
        } catch (Exception e) {
            log.error("[W7] 报告任务 {} 生成失败", task.getTaskNo(), e);
            cleanup(reportId);
            TsReportTask fail = new TsReportTask();
            fail.setTaskId(taskId);
            fail.setTaskStatus(ReportTaskStatusEnum.FAILED.getCode());
            fail.setEndTime(new Date());
            fail.setFailReason(StringUtils.substring(StringUtils.defaultIfBlank(e.getMessage(), e.getClass().getSimpleName()), 0, 500));
            taskMapper.update(fail, Wrappers.<TsReportTask>lambdaUpdate().eq(TsReportTask::getTaskId, taskId)
                .eq(TsReportTask::getTaskStatus, ReportTaskStatusEnum.RUNNING.getCode()).eq(TsReportTask::getRetryCount, runNo));
            todoService.createForUser(TsConstants.EndType.SPACE, task.getSpaceId(), TsConstants.TodoBiz.REPORT,
                "报告「" + task.getReportTitle() + "」生成失败，请重试", TsConstants.TodoBiz.REPORT, taskId, task.getTaskNo(),
                ROUTE, "ts:report:retry", task.getCreateBy(), task.getCreateBy());
            notify(task, operatorId, false, fail.getFailReason());
        }
    }

    public static String fileName(Long reportId) {
        return fileName(reportId, null);
    }

    /** 存储文件名：report-{id}.pdf / .docx */
    public static String fileName(Long reportId, String exportFormat) {
        return "report-" + reportId + (isDocx(exportFormat) ? ".docx" : ".pdf");
    }

    public static boolean isDocx(String exportFormat) {
        return "DOCX".equalsIgnoreCase(exportFormat);
    }

    private static SimplePdfWriter.Result simple(String title, String sub, List<ReportPdfRenderer.Section> sections) {
        List<SimplePdfWriter.Section> ss = new ArrayList<>();
        for (int i = 0; i < sections.size(); i++) {
            ReportPdfRenderer.Section s = sections.get(i);
            ss.add(new SimplePdfWriter.Section((i + 1) + "、" + s.title(), SimplePdfWriter.htmlToText(s.html())));
        }
        return SimplePdfWriter.render(title, sub, ss);
    }

    /** 取消：由 Service 在事务内置状态，生成线程在章节边界感知 */
    public static String cancelReason() {
        return CANCEL_REASON;
    }

    private void ensureRunning(Long taskId, int runNo) {
        TsReportTask t = taskMapper.selectById(taskId);
        if (t == null || !ReportTaskStatusEnum.RUNNING.getCode().equals(t.getTaskStatus())
            || (t.getRetryCount() == null ? 0 : t.getRetryCount()) != runNo) {
            throw new CanceledException();
        }
    }

    private void progress(Long taskId, int p, int runNo) {
        TsReportTask u = new TsReportTask();
        u.setTaskId(taskId);
        u.setProgress(Math.min(99, p));
        taskMapper.update(u, Wrappers.<TsReportTask>lambdaUpdate().eq(TsReportTask::getTaskId, taskId)
            .eq(TsReportTask::getTaskStatus, ReportTaskStatusEnum.RUNNING.getCode()).eq(TsReportTask::getRetryCount, runNo));
    }

    /** 失败 / 取消时清理半成品 */
    public void cleanup(Long reportId) {
        if (reportId == null) {
            return;
        }
        try {
            // 半成品物理删除（ts_report 带 @TableLogic，deleteById 只会置 del_flag，需直接 SQL）
            jdbc.update("delete from ts_report_section where report_id = ?", reportId);
            jdbc.update("delete from ts_report where report_id = ?", reportId);
            for (String fmt : new String[]{"PDF", "DOCX"}) {
                File f = fileStore.resolve(null, LocalReportFileStore.DIR.resolve(fileName(reportId, fmt)).toString());
                if (f != null) {
                    Files.deleteIfExists(f.toPath());
                }
            }
        } catch (Exception ex) {
            log.warn("[W7] 清理报告半成品失败 reportId={}", reportId, ex);
        }
    }

    private void notify(TsReportTask task, Long operatorId, boolean success, String reason) {
        try {
            Set<Long> users = new LinkedHashSet<>();
            if (task.getCreateBy() != null) {
                users.add(task.getCreateBy());
            }
            if (operatorId != null) {
                users.add(operatorId);
            }
            if (StringUtils.isNotBlank(task.getNotifyUserIds())) {
                for (String s : task.getNotifyUserIds().split(",")) {
                    if (StringUtils.isNotBlank(s)) {
                        users.add(Long.valueOf(s.trim()));
                    }
                }
            }
            String title = success ? "报告「" + task.getReportTitle() + "」已生成" : "报告「" + task.getReportTitle() + "」生成失败";
            String content = success ? "报告编号 " + task.getTaskNo() + " 已生成完毕，可前往报告中心在线预览或下载（下载链接 30 分钟有效）。"
                : "报告编号 " + task.getTaskNo() + " 生成失败：" + reason + "。可在报告中心重试（最多 3 次）。";
            messageService.sendToUsers(MsgTypeEnum.PLATFORM.getCode(), task.getSpaceId(), title, content, TsConstants.TodoBiz.REPORT, task.getTaskId(), ROUTE, users);
        } catch (Exception e) {
            log.warn("[W7] 报告通知发送失败 task={}", task.getTaskNo(), e);
        }
    }

    /** 任务被取消（状态已非 RUNNING） */
    public static class CanceledException extends RuntimeException {
        private static final long serialVersionUID = 1L;
    }
}
