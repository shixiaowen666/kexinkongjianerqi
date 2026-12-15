package org.dromara.trustspace.shelf.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.time.LocalDate;
import java.util.Date;

/**
 * 需求超市上架 ts_demand_shelf（W4 发布 / W1 审核）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_demand_shelf")
public class TsDemandShelf extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;
    @TableId
    private Long shelfId;
    private Long spaceId;
    private Long demandId;
    private Integer sortNo;
    private LocalDate validUntil;
    private String shelfDesc;
    /** PENDING / APPROVED / REJECTED */
    private String auditStatus;
    private Long auditUserId;
    private Date auditTime;
    private String auditRemark;
    /** AUDITING / ON / OFF / EXPIRED */
    private String shelfStatus;
    private Date publishTime;
    private Date offTime;
}
