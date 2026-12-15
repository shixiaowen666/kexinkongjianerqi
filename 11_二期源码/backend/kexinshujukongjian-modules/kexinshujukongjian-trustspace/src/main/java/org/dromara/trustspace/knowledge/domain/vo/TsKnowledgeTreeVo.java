package org.dromara.trustspace.knowledge.domain.vo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;

/**
 * 知识栏目树节点（固定 9 栏目 + 各栏目已发布数 / 置顶数）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TsKnowledgeTreeVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private String columnCode;
    private String columnName;
    private Integer sortNo;
    private Long publishedCount;
    private Long draftCount;
    private Long topCount;
}
