package org.dromara.trustspace.insight.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

/**
 * 业绩分析 / 看板查询参数（P12 / P13）
 * <p>
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsPerfQueryBo {

    /** THIS_MONTH（默认）/ THIS_QUARTER / YEAR / 30D / 90D / CUSTOM */
    private String period;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate start;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate end;
    /** 看板维度：INDUSTRY / REGION / STAGE / OWNER */
    private String dim;
    /** 可选：限定部门（ALL 范围下有效） */
    private Long deptId;
    private Integer limit;
}
