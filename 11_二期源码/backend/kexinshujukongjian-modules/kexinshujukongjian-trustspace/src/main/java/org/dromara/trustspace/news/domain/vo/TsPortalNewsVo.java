package org.dromara.trustspace.news.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户新闻公开视图（匿名只读；列表不含正文，详情含正文）
 * <p>
 * 契约：GET /trustspace/portal/{slug}/news（分页）、/news/top（置顶 ≤3）、/news/{id}（详情，阅读量 +1）
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalNewsVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long newsId;
    private String title;
    private String summary;
    private String coverUrl;
    private String content;
    private String source;
    private String author;
    private Date publishTime;
    private String topFlag;
    private Long readCount;
}
