package org.dromara.trustspace.shelf.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.shelf.domain.TsDemandShelf;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.Date;

/**
 * 需求超市上架 Vo（关联需求摘要）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsDemandShelf.class)
public class TsDemandShelfVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long shelfId;
    private Long spaceId;
    private Long demandId;
    private String demandNo;
    private String demandName;
    private String industryCode;
    private String proposerName;
    private String urgency;
    private String demandStatus;
    private Integer sortNo;
    private LocalDate validUntil;
    private String shelfDesc;
    private String auditStatus;
    private Long auditUserId;
    private Date auditTime;
    private String auditRemark;
    private String shelfStatus;
    private Date publishTime;
    private Date offTime;
    private Long createBy;
    private Date createTime;
}
