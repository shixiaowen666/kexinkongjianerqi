package org.dromara.trustspace.space.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;

/**
 * 子空间行业预置模板 ts_space_template
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_space_template")
public class TsSpaceTemplate extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long templateId;
    private String templateCode;
    private String industryCode;
    private String industryName;
    private String themeColor;
    private String defaultTitle;
    private String defaultColumns;
    private String industryTags;
    private String previewUrl;
    private Integer sortNo;
    private String status;
}
