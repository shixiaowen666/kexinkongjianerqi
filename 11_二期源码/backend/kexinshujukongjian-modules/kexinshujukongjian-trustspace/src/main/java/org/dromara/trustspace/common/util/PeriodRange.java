package org.dromara.trustspace.common.util;

import lombok.Data;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.StatPeriodEnum;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * 统计周期解析：今日 / 近 7 天 / 近 30 天 / 近 90 天 / 本周 / 本月 / 本季 / 本年 / 自定义（校验：开始必填、结束 ≥ 开始、跨度 ≤365 天）
 * <p>
 * 自然周期（本周/本月/本季/本年）的「上一周期」取上一个自然周期的同等长度（如本月 1 日–今日 对比 上月 1 日–上月同日）。
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11　修改：2026-12-12 架构师加 THIS_WEEK/THIS_MONTH/THIS_QUARTER（W6-R2-1）
 *
 * @author 蚂蚁
 */
@Data
public class PeriodRange {

    private LocalDate start;
    private LocalDate end;
    /** 上一周期（用于环比） */
    private LocalDate prevStart;
    private LocalDate prevEnd;

    public static PeriodRange resolve(String period, LocalDate customStart, LocalDate customEnd) {
        return resolve(period, customStart, customEnd, TsConstants.MAX_PERIOD_DAYS);
    }

    public static PeriodRange resolve(String period, LocalDate customStart, LocalDate customEnd, int maxDays) {
        StatPeriodEnum p = StatPeriodEnum.of(period);
        LocalDate today = LocalDate.now();
        PeriodRange r = new PeriodRange();
        switch (p) {
            case TODAY -> {
                r.start = today;
                r.end = today;
            }
            case YEAR -> {
                r.start = today.withDayOfYear(1);
                r.end = today;
            }
            case THIS_WEEK -> {
                r.start = today.with(java.time.DayOfWeek.MONDAY);
                r.end = today;
            }
            case THIS_MONTH -> {
                r.start = today.withDayOfMonth(1);
                r.end = today;
            }
            case THIS_QUARTER -> {
                int qStartMonth = (today.getMonthValue() - 1) / 3 * 3 + 1;
                r.start = LocalDate.of(today.getYear(), qStartMonth, 1);
                r.end = today;
            }
            case CUSTOM -> {
                if (customStart == null) {
                    throw new ServiceException("自定义区间时开始日期必填");
                }
                LocalDate e = customEnd == null ? today : customEnd;
                if (e.isBefore(customStart)) {
                    throw new ServiceException("结束日期不得早于开始日期");
                }
                if (ChronoUnit.DAYS.between(customStart, e) > maxDays) {
                    throw new ServiceException("时间跨度不得超过 " + maxDays + " 天");
                }
                r.start = customStart;
                r.end = e;
            }
            default -> {
                r.end = today;
                r.start = today.minusDays(p.getDays() - 1L);
            }
        }
        long days = ChronoUnit.DAYS.between(r.start, r.end) + 1;
        r.prevEnd = r.start.minusDays(1);
        r.prevStart = r.prevEnd.minusDays(days - 1);
        return r;
    }

    public long days() {
        return ChronoUnit.DAYS.between(start, end) + 1;
    }
}
