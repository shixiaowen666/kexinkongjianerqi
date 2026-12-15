package org.dromara.trustspace.report.service.impl;

import cn.hutool.core.util.IdUtil;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.common.redis.utils.RedisUtils;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.report.domain.TsReport;
import org.dromara.trustspace.report.domain.TsReportSection;
import org.dromara.trustspace.report.domain.TsReportTask;
import org.dromara.trustspace.report.domain.vo.TsReportDownloadVo;
import org.dromara.trustspace.report.domain.vo.TsReportSectionVo;
import org.dromara.trustspace.report.domain.vo.TsReportVo;
import org.dromara.trustspace.report.mapper.TsReportMapper;
import org.dromara.trustspace.report.mapper.TsReportSectionMapper;
import org.dromara.trustspace.report.service.ITsReportService;
import org.dromara.trustspace.report.service.ITsReportTaskService;
import org.dromara.trustspace.report.service.support.LocalReportFileStore;
import org.dromara.trustspace.report.service.support.ReportFileStore;
import org.dromara.trustspace.report.service.support.ReportDocxRenderer;
import org.dromara.trustspace.report.service.support.ReportGenerator;
import org.dromara.trustspace.report.service.support.ReportTemplateRegistry;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.time.Duration;
import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * 报告实现：详情 / 章节 / 临时下载令牌（Redis TTL 30 分钟，token → reportId）/ 下载（本地直出或 OSS 重定向）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TsReportServiceImpl implements ITsReportService {

    public static final Duration TOKEN_TTL = Duration.ofMinutes(30);
    private static final String TOKEN_KEY = "trustspace:report:dl:";

    private final TsReportMapper reportMapper;
    private final TsReportSectionMapper sectionMapper;
    private final ITsReportTaskService taskService;
    private final ReportFileStore fileStore;
    private final ITsSpaceService spaceService;

    @Override
    public TsReportVo getById(Long reportId) {
        TsReport report = requireVisible(reportId);
        TsReportVo vo = reportMapper.selectVoById(reportId);
        vo.setTemplateName(ReportTemplateRegistry.templateName(vo.getTemplateCode()));
        TsReportTask task = taskService.requireTask(report.getTaskId());
        vo.setTaskNo(task.getTaskNo());
        if (vo.getSpaceId() == null) {
            vo.setSpaceName("全部空间");
        } else {
            TsSpace s = spaceService.getEntity(vo.getSpaceId());
            vo.setSpaceName(s == null ? String.valueOf(vo.getSpaceId()) : s.getSpaceName());
        }
        if (StringUtils.isNotBlank(vo.getStructureJson())) {
            try {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> st = JsonUtils.parseArray(vo.getStructureJson(), (Class<Map<String, Object>>) (Class<?>) Map.class);
                vo.setStructure(st);
            } catch (Exception ignore) {
                vo.setStructure(List.of());
            }
        }
        vo.setFileReady(resolveFile(report) != null || (!fileStore.isLocal() && report.getOssId() != null));
        return vo;
    }

    @Override
    public List<TsReportSectionVo> sections(Long reportId) {
        requireVisible(reportId);
        return sectionMapper.selectVoList(Wrappers.<TsReportSection>lambdaQuery().eq(TsReportSection::getReportId, reportId)
            .orderByAsc(TsReportSection::getSortNo));
    }

    @Override
    public TsReportDownloadVo downloadUrl(Long reportId) {
        TsReport report = requireVisible(reportId);
        TsReportDownloadVo vo = new TsReportDownloadVo();
        vo.setFileName(downloadName(report));
        vo.setFileSize(report.getFileSize());
        Date expireAt = new Date(System.currentTimeMillis() + TOKEN_TTL.toMillis());
        vo.setExpireAt(expireAt);
        if (!fileStore.isLocal() && report.getOssId() != null) {
            // OSS 模式：仍签发令牌经本接口中转，避免对外暴露永久直链
            String token = issue(reportId);
            vo.setUrl("/trustspace/report/" + reportId + "/file?token=" + token);
            return vo;
        }
        if (resolveFile(report) == null) {
            throw new ServiceException("报告文件尚未生成或已清理，请重新生成");
        }
        String token = issue(reportId);
        vo.setUrl("/trustspace/report/" + reportId + "/file?token=" + token);
        return vo;
    }

    @Override
    public void download(Long reportId, String token, boolean inline, HttpServletResponse response) {
        if (StringUtils.isBlank(token)) {
            forbid(response, "下载令牌缺失");
            return;
        }
        Object bound = RedisUtils.getCacheObject(TOKEN_KEY + token);
        if (bound == null || !String.valueOf(bound).equals(String.valueOf(reportId))) {
            forbid(response, "下载链接已过期或无效，请重新获取");
            return;
        }
        TsReport report = reportMapper.selectById(reportId);
        if (report == null || !TsConstants.DEL_NORMAL.equals(report.getDelFlag())) {
            forbid(response, "报告不存在或已删除");
            return;
        }
        File f = resolveFile(report);
        try {
            if (f == null) {
                String url = fileStore.ossUrl(report.getOssId());
                if (url == null) {
                    forbid(response, "报告文件不存在");
                    return;
                }
                response.sendRedirect(url);
                return;
            }
            response.reset();
            response.setContentType(ReportGenerator.isDocx(report.getExportFormat()) ? ReportDocxRenderer.CONTENT_TYPE : "application/pdf");
            response.setContentLengthLong(f.length());
            String name = URLEncoder.encode(downloadName(report), StandardCharsets.UTF_8).replace("+", "%20");
            response.setHeader("Content-Disposition", (inline ? "inline" : "attachment") + "; filename*=UTF-8''" + name);
            response.setHeader("Cache-Control", "no-store");
            try (OutputStream os = response.getOutputStream()) {
                Files.copy(f.toPath(), os);
                os.flush();
            }
        } catch (IOException e) {
            log.warn("[W7] 报告下载写出失败 reportId={}", reportId, e);
        }
    }

    // ------------------------------------------------------------------ private

    private String issue(Long reportId) {
        String token = IdUtil.fastSimpleUUID();
        RedisUtils.setCacheObject(TOKEN_KEY + token, String.valueOf(reportId), TOKEN_TTL);
        return token;
    }

    private TsReport requireVisible(Long reportId) {
        TsReport report = reportMapper.selectById(reportId);
        if (report == null) {
            throw new ServiceException("报告不存在");
        }
        TsReportTask task = taskService.requireTask(report.getTaskId());
        if (!taskService.canView(task)) {
            throw new ServiceException("仅可查看本人创建或抄送本人的报告");
        }
        return report;
    }

    private File resolveFile(TsReport report) {
        return fileStore.resolve(report.getOssId(), LocalReportFileStore.DIR.resolve(ReportGenerator.fileName(report.getReportId(), report.getExportFormat())).toString());
    }

    private static String downloadName(TsReport report) {
        String base = report.getReportTitle() == null ? "report" : report.getReportTitle().replaceAll("[\\\\/:*?\"<>|\\s]", "_");
        return base + (ReportGenerator.isDocx(report.getExportFormat()) ? ".docx" : ".pdf");
    }

    private static void forbid(HttpServletResponse response, String msg) {
        try {
            response.reset();
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"code\":403,\"msg\":\"" + msg + "\"}");
            response.getWriter().flush();
        } catch (IOException ignore) {
            // ignore
        }
    }
}
