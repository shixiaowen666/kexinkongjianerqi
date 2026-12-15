package org.dromara.trustspace.news.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 子空间新闻 ts_space_news（F-3 / Q-F3：每子空间一套；门户「新闻中心」栏目 + 首页资讯区块）
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_space_news")
public class TsSpaceNews extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;
    @TableId
    private Long newsId;
    private Long spaceId;
    private String title;
    private String summary;
    private Long coverOssId;
    /** 富文本 HTML（后端 sanitize） */
    private String content;
    private String source;
    private String author;
    private Date publishTime;
    /** 0 / 1；同空间 ≤3 */
    private String topFlag;
    private Long readCount;
    /** DRAFT / PUBLISHED / OFFLINE */
    private String publishStatus;
    @TableLogic
    private String delFlag;
}
