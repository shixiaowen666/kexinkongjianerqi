package org.dromara.trustspace.report.domain.vo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 报告模板（代码内置：日 / 周 / 月 / 季 / 专题 × 可选章节）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TsReportTemplateVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private String templateCode;
    private String templateName;
    /** 周期值格式说明（如 yyyy-MM） */
    private String periodFormat;
    /** 周期值示例（默认值：上一周期） */
    private String periodExample;
    /** 可选章节 */
    private List<SectionMeta> sections;
    /** 默认勾选章节编码 */
    private List<String> defaultSections;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SectionMeta implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String code;
        private String title;
        private String desc;
    }
}
