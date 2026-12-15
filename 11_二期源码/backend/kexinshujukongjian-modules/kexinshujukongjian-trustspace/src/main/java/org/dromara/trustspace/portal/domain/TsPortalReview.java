package org.dromara.trustspace.portal.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户产品客户评价 ts_portal_review（W2 自有表实体）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_portal_review")
public class TsPortalReview implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long reviewId;
    private Long spaceId;
    private Long productId;
    private Long orderId;
    private String reviewerName;
    private Long reviewerUserId;
    private Integer score;
    private String content;
    private Date reviewTime;
    /** 0 正常 / 1 隐藏 */
    private String status;
}
