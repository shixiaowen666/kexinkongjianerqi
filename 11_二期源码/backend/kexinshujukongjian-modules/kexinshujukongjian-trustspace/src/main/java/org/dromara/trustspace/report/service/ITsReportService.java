package org.dromara.trustspace.report.service;

import jakarta.servlet.http.HttpServletResponse;
import org.dromara.trustspace.report.domain.vo.TsReportDownloadVo;
import org.dromara.trustspace.report.domain.vo.TsReportSectionVo;
import org.dromara.trustspace.report.domain.vo.TsReportVo;

import java.util.List;

/**
 * 报告服务（P24）：详情 / 章节预览 / 30 分钟临时下载链接 / 文件下载（令牌校验）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsReportService {

    TsReportVo getById(Long reportId);

    List<TsReportSectionVo> sections(Long reportId);

    /** 签发临时下载令牌（Redis TTL 30 分钟） */
    TsReportDownloadVo downloadUrl(Long reportId);

    /** 下载（@SaIgnore 端点调用；令牌无效 / 过期 → 403） */
    void download(Long reportId, String token, boolean inline, HttpServletResponse response);
}
