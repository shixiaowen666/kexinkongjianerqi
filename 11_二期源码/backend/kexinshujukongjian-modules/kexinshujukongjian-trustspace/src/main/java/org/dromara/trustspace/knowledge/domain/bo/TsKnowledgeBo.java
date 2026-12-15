package org.dromara.trustspace.knowledge.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.knowledge.domain.TsKnowledge;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.List;

/**
 * 知识发布 / 编辑 业务对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsKnowledge.class, reverseConvertGenerate = false)
public class TsKnowledgeBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "知识 ID 不能为空", groups = EditGroup.class)
    private Long knowledgeId;

    @NotBlank(message = "所属栏目不能为空", groups = {AddGroup.class, EditGroup.class})
    private String columnCode;

    @Xss(message = "标题不能包含脚本字符")
    @NotBlank(message = "标题不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 100, message = "标题 2–100 字", groups = {AddGroup.class, EditGroup.class})
    private String title;

    @Size(max = 300, message = "摘要不超过 300 字", groups = {AddGroup.class, EditGroup.class})
    private String summary;

    /** 富文本（后端过滤 script / on* 事件） */
    @NotBlank(message = "正文不能为空", groups = {AddGroup.class, EditGroup.class})
    private String content;

    @Size(max = 100, message = "来源不超过 100 字", groups = {AddGroup.class, EditGroup.class})
    private String source;

    private LocalDate effectiveDate;

    @Size(max = 200, message = "标签总长不超过 200 字", groups = {AddGroup.class, EditGroup.class})
    private String tags;

    /** true=仅存草稿（DRAFT）；默认直接发布 */
    private Boolean saveAsDraft;

    /** 附件 ossId 列表 */
    private List<Long> attachmentOssIds;
}
