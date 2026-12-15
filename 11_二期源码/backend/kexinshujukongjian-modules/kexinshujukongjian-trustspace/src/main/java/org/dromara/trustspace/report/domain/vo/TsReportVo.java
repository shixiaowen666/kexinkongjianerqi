package org.dromara.trustspace.report.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.report.domain.TsReport;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * 报告视图对象（含目录结构）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsReport.class)
public class TsReportVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long reportId;
    private Long taskId;
    private String taskNo;
    private String reportTitle;
    private String templateCode;
    private String templateName;
    private String periodValue;
    private String spaceScope;
    private Long spaceId;
    private String spaceName;
    private String exportFormat;
    private Long ossId;
    private Long fileSize;
    private Integer pageCount;
    private String structureJson;
    /** 目录 [{code,title}] */
    private List<Map<String, Object>> structure;
    private Long generateUserId;
    private String generateUserName;
    private Date generateTime;
    /** 文件是否可下载（dev 本地文件存在 / 有 ossId） */
    private Boolean fileReady;
}
