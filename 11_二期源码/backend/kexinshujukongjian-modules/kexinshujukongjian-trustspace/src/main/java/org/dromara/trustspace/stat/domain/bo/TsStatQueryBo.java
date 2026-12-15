package org.dromara.trustspace.stat.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

/**
 * 统计通用查询入参：空间（0 / 空 = 全部，仅管理员）+ 周期（TODAY/7D/30D/90D/YEAR/CUSTOM）+ 自定义起止
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatQueryBo {

    private Long spaceId;
    private String period;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate start;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate end;
    /** trend 粒度：DAY / WEEK / MONTH */
    private String granularity;
    /** distribution 维度：INDUSTRY / REGION / TYPE */
    private String dim;
    /** top 类型：PRODUCT / PARTNER */
    private String type;
    private Integer limit;
    /** topic：TRADE / DEMAND / PARTNER / PRODUCT */
    private String topic;
    /** growth：指标键 + 对比方式 YOY / MOM */
    private String metric;
    private String compare;
    /** topic 排名排序：AMOUNT 交易额（默认）/ COUNT 订单量 / MOM 环比增幅 */
    private String sortBy;
}
