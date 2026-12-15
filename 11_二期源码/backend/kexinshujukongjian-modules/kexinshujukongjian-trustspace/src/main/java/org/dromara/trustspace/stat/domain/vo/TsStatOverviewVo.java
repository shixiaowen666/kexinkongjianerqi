package org.dromara.trustspace.stat.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.List;

/**
 * P21 生态经营总览：范围 + 周期 + 指标卡（含环比）+ 最近汇总日期
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatOverviewVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 0 = 全部空间 */
    private Long spaceId;
    private String spaceName;
    private String industryCode;
    private String themeColor;
    private String period;
    /** 对比方式 MOM 环比 / YOY 同比 */
    private String compare;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private LocalDate prevStart;
    private LocalDate prevEnd;
    /** ts_stat_daily 最近一次汇总日期 */
    private LocalDate lastStatDate;
    /** 当前范围内已生效空间数 */
    private Integer spaceCount;
    private List<TsStatMetricVo> metrics;
}
