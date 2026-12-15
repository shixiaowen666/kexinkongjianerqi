package org.dromara.trustspace.knowledge.domain.vo;

import lombok.Data;
import org.dromara.trustspace.common.domain.AttachmentVo;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

/**
 * 知识门户公开视图（匿名只读；列表不含正文，详情含正文；无发布人 / 权限字段）
 * <p>
 * 契约冻结：GET /trustspace/knowledge/public/list 与 /public/{id} 返回本对象（W2 门户 about 页「政策 / 公告」接入）。
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsKnowledgePublicVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    /** 知识 ID */
    private Long id;
    /** 栏目编码（= category，9 栏目之一） */
    private String category;
    /** 栏目名称 */
    private String categoryName;
    private String title;
    private String summary;
    /** 来源（发文单位 / 媒体） */
    private String source;
    /** 生效 / 发文日期 */
    private LocalDate effectiveDate;
    private String tags;
    private String topFlag;
    private Long readCount;
    /** 发布时间（取 update_time；首发等于 create_time） */
    private Date publishTime;
    /** 正文（仅详情接口返回） */
    private String content;
    /** 附件（仅详情接口返回） */
    private List<AttachmentVo> attachments;
}
