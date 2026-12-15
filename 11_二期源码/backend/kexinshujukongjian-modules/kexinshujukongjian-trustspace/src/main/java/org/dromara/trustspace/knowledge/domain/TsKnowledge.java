package org.dromara.trustspace.knowledge.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.time.LocalDate;

/**
 * 知识条目 ts_knowledge（9 栏目知识树）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_knowledge")
public class TsKnowledge extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long knowledgeId;
    /** INDUSTRY / CASE / WIKI / GUIDE / SUPPORT / NEWS / TRAINING / POLICY / MARKETING */
    private String columnCode;
    private String title;
    private String summary;
    /** 富文本 HTML */
    private String content;
    private String source;
    private LocalDate effectiveDate;
    private String tags;
    /** 0 / 1；全局置顶 ≤3 */
    private String topFlag;
    private Integer attachmentCount;
    private Long readCount;
    /** DRAFT / PUBLISHED */
    private String publishStatus;
    @TableLogic
    private String delFlag;
}
