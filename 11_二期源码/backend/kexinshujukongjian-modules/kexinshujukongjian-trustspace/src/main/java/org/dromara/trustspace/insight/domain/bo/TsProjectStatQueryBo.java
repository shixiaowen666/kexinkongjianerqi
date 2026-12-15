package org.dromara.trustspace.insight.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;
import java.util.List;

/**
 * 项目统计查询参数（P16）
 * <p>
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectStatQueryBo {

    /** 立项时间周期：YEAR（默认）/ THIS_QUARTER / THIS_MONTH / 90D / CUSTOM */
    private String period;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate start;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate end;
    /** 下钻维度：INDUSTRY / REGION / PARTNER / TIME */
    private String dim;
    /** 维度值过滤（export / risk 按当前下钻过滤） */
    private String dimValue;
    /** 风险清单类型：DELAYED / RISK / ALL（默认 ALL） */
    private String riskType;
    private List<String> statusList;
    private String keyword;
    private Integer limit;
}
