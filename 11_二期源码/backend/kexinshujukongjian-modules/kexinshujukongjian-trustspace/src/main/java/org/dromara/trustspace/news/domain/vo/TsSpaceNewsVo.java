package org.dromara.trustspace.news.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.news.domain.TsSpaceNews;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 子空间新闻视图（管理端；列表不含正文）
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSpaceNews.class)
public class TsSpaceNewsVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long newsId;
    private Long spaceId;
    private String spaceName;
    private String title;
    private String summary;
    private Long coverOssId;
    private String coverUrl;
    private String content;
    private String source;
    private String author;
    private Date publishTime;
    private String topFlag;
    private Long readCount;
    private String publishStatus;
    private Long createBy;
    private String createByName;
    private Date createTime;
    private Date updateTime;
}
