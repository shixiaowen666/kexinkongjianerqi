package org.dromara.trustspace.space.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.space.domain.TsSpaceTemplate;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;
import java.util.Map;

/**
 * 子空间行业模板视图对象
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSpaceTemplate.class)
public class TsSpaceTemplateVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long templateId;
    private String templateCode;
    private String industryCode;
    private String industryName;
    private String themeColor;
    private String defaultTitle;
    /** 原始 JSON */
    private String defaultColumns;
    /** 解析后的栏目列表 [{code,name,sort}] */
    private List<Map<String, Object>> columns;
    private String industryTags;
    private List<String> tags;
    private String previewUrl;
    private Integer sortNo;
    private String status;
}
