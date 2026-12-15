package org.dromara.trustspace.phase1.dto;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 一期检索通用入参（资源 / 产品 / 主体 / 订单 共用，按需取字段）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class P1PageQuery implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Integer pageNum = 1;
    private Integer pageSize = 12;
    private String keyword;
    private List<String> types;
    private String categoryL1;
    private String categoryL2;
    private String industryCode;
    private String sourceDept;
    private List<String> securityLevels;
    private String dataScale;
    private List<String> deliveryModes;
    private Long subjectId;
    private List<Long> ids;
    private BigDecimal priceMin;
    private BigDecimal priceMax;
    private Date updateFrom;
    private Date updateTo;
    private String orderBy;
    private Boolean asc;
    private Long spaceId;
    private String orderStatus;
    private Date orderFrom;
    private Date orderTo;
}
