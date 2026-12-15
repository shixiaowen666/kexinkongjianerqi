package org.dromara.trustspace.stat.domain.vo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * 统计指标卡：当前值 / 上期值 / 环比（%，一位小数；上期为 0 时 null）/ 下钻路由
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TsStatMetricVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 指标键，与 ts_stat_daily 列名的驼峰一致：orderCount / orderAmount / activeUsers / newDemands / newPartners */
    private String key;
    private String label;
    private BigDecimal value;
    private BigDecimal prevValue;
    private BigDecimal ratio;
    /** COUNT / AMOUNT / PERCENT */
    private String unit;
    private String route;
    private String perms;

    public static TsStatMetricVo of(String key, String label, Number value, Number prev, String unit, String route, String perms) {
        BigDecimal v = value == null ? BigDecimal.ZERO : new BigDecimal(value.toString());
        BigDecimal p = prev == null ? null : new BigDecimal(prev.toString());
        return new TsStatMetricVo(key, label, v, p, ratio(v, p), unit, route, perms);
    }

    public static BigDecimal ratio(BigDecimal v, BigDecimal p) {
        if (v == null || p == null || p.signum() == 0) {
            return null;
        }
        return v.subtract(p).multiply(BigDecimal.valueOf(100)).divide(p, 1, RoundingMode.HALF_UP);
    }
}
