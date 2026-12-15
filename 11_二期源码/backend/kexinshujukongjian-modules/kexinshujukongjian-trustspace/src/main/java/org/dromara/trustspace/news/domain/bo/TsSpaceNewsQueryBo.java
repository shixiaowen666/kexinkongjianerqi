package org.dromara.trustspace.news.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 子空间新闻查询条件（管理端）
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Data
public class TsSpaceNewsQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    /** 为空时取 X-Space-Id；管理员可传任意空间 */
    private Long spaceId;
    /** 标题 / 摘要 / 来源 */
    private String keyword;
    private List<String> publishStatusList;
    /** 1 仅置顶 */
    private String topFlag;
}
