package org.dromara.trustspace.phase1.dto;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.phase1.domain.TsP1Order;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 一期订单 DTO
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsP1Order.class)
public class P1OrderDTO implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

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
}
