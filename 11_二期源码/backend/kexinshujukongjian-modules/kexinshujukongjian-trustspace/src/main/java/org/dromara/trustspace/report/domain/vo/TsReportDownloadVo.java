package org.dromara.trustspace.report.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 报告临时下载链接（30 分钟有效）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsReportDownloadVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 相对后端前缀的路径（/trustspace/report/{id}/file?token=）或 OSS 绝对地址 */
    private String url;
    private Date expireAt;
    private String fileName;
    private Long fileSize;
}
