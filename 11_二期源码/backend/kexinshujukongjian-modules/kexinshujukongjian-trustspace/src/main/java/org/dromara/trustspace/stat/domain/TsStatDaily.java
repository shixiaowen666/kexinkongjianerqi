package org.dromara.trustspace.stat.domain;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;

/**
 * 经营日汇总 ts_stat_daily（联合主键 stat_date + space_id；写入经 TsStatDailyMapper.insertRow）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_stat_daily")
public class TsStatDaily implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private LocalDate statDate;
    private Long spaceId;
    private String industryCode;
    private String regionCity;
    private Long orderCount = 0L;
    private BigDecimal orderAmount = BigDecimal.ZERO;
    private Long activeUsers = 0L;
    private Long newDemands = 0L;
    private Long newPartners = 0L;
    private Long newSolutions = 0L;
    private Long shelfResources = 0L;
    private Long shelfProducts = 0L;
    private Long visitCount = 0L;
    private Date updateTime;
}
