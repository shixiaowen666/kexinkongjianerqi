package org.dromara.trustspace.report.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 报告章节 ts_report_section（在线预览按章节加载）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_report_section")
public class TsReportSection implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long sectionId;
    private Long reportId;
    private String sectionCode;
    private String title;
    private Integer sortNo;
    private String contentHtml;
    /** ECharts 简化配置 {type,x[],series[]} / {type:'pie',data[]} */
    private String chartJson;
    /** 指标 {key: value} */
    private String metricsJson;
}
