package org.dromara.trustspace.knowledge.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 知识查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsKnowledgeQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 标题 / 摘要 / 标签 / 来源 */
    private String keyword;
    private String columnCode;
    private List<String> publishStatusList;
    /** 1 仅置顶 */
    private String topFlag;
    /** 仅本人发布 */
    private Boolean mineOnly;
}
