package org.dromara.trustspace.stat.domain;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;

/**
 * 经营维度日汇总 ts_stat_dim_daily（dim_type = INDUSTRY / REGION / PARTNER / PRODUCT）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_stat_dim_daily")
public class TsStatDimDaily implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private LocalDate statDate;
    private Long spaceId;
    private String dimType;
    private String dimValue;
    private String dimName;
    private Long orderCount = 0L;
    private BigDecimal orderAmount = BigDecimal.ZERO;
    private Long demandCount = 0L;
    private Long partnerCount = 0L;
    private Date updateTime;
}
