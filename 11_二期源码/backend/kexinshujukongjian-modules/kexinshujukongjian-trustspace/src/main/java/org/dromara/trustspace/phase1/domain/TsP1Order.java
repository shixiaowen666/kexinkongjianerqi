package org.dromara.trustspace.phase1.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 一期订单本地镜像 ts_p1_order
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_p1_order")
public class TsP1Order implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long orderId;
    private String orderNo;
    private Long spaceId;
    private Long productId;
    private String productName;
    private Long sellerSubject;
    private Long buyerSubject;
    private String buyerName;
    private Long buyerUserId;
    private BigDecimal amount;
    private String orderStatus;
    private String regionCity;
    private String industryCode;
    private Date orderTime;
    private Date payTime;
    private Date finishTime;
    private Date createTime;
    private Date updateTime;
}
