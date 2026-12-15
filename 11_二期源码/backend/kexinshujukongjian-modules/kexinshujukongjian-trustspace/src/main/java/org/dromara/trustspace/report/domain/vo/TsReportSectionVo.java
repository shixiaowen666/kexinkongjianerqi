package org.dromara.trustspace.report.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.report.domain.TsReportSection;

import java.io.Serial;
import java.io.Serializable;

/**
 * 报告章节视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsReportSection.class)
public class TsReportSectionVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long sectionId;
    private Long reportId;
    private String sectionCode;
    private String title;
    private Integer sortNo;
    private String contentHtml;
    private String chartJson;
    private String metricsJson;
}
