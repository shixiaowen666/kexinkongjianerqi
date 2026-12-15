package org.dromara.trustspace.knowledge.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.common.domain.AttachmentVo;
import org.dromara.trustspace.knowledge.domain.TsKnowledge;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

/**
 * 知识视图（列表不含 content；详情含正文 / 附件）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsKnowledge.class)
public class TsKnowledgeVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long knowledgeId;
    private String columnCode;
    private String columnName;
    private String title;
    private String summary;
    private String content;
    private String source;
    private LocalDate effectiveDate;
    private String tags;
    private String topFlag;
    private Integer attachmentCount;
    private Long readCount;
    private String publishStatus;
    private Long createBy;
    private String createByName;
    private Date createTime;
    private Date updateTime;
    private Boolean canEdit;
    private List<AttachmentVo> attachments;
}
