package org.dromara.trustspace.workbench.domain.vo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 指标卡：当前值 / 上期值 / 环比（%，一位小数；上期为 0 时为 null）/ 跳转路由
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MetricVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String key;
    private String label;
    private BigDecimal value;
    private BigDecimal prevValue;
    private BigDecimal ratio;
    /** COUNT / AMOUNT / PERCENT */
    private String unit;
    private String route;
    private String perms;

    public static MetricVo of(String key, String label, Number value, Number prev, String unit, String route, String perms) {
        BigDecimal v = value == null ? BigDecimal.ZERO : new BigDecimal(value.toString());
        BigDecimal p = prev == null ? null : new BigDecimal(prev.toString());
        BigDecimal ratio = null;
        if (p != null && p.signum() != 0) {
            ratio = v.subtract(p).multiply(BigDecimal.valueOf(100)).divide(p, 1, java.math.RoundingMode.HALF_UP);
        }
        return new MetricVo(key, label, v, p, ratio, unit, route, perms);
    }
}
