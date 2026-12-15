package org.dromara.trustspace.news.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.news.domain.TsSpaceNews;

import java.io.Serial;
import java.io.Serializable;

/**
 * 子空间新闻 新增 / 编辑 业务对象
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSpaceNews.class, reverseConvertGenerate = false)
public class TsSpaceNewsBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    @NotNull(message = "新闻 ID 不能为空", groups = EditGroup.class)
    private Long newsId;
    @NotNull(message = "所属空间不能为空", groups = {AddGroup.class, EditGroup.class})
    private Long spaceId;
    @Xss(message = "标题不能包含脚本字符")
    @NotBlank(message = "标题不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 100, message = "标题 2–100 字", groups = {AddGroup.class, EditGroup.class})
    private String title;
    @Size(max = 300, message = "摘要不超过 300 字", groups = {AddGroup.class, EditGroup.class})
    private String summary;
    private Long coverOssId;
    @NotBlank(message = "正文不能为空", groups = {AddGroup.class, EditGroup.class})
    private String content;
    @Size(max = 100, message = "来源不超过 100 字", groups = {AddGroup.class, EditGroup.class})
    private String source;
    @Size(max = 50, message = "作者不超过 50 字", groups = {AddGroup.class, EditGroup.class})
    private String author;
    /** true=仅存草稿；默认直接发布（Q-F3：管理员 / 运营负责人直接发布，无审核） */
    private Boolean saveAsDraft;
}
