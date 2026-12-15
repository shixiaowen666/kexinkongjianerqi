package org.dromara.trustspace.stat.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 结构变化项：维度在当期 / 对比期的值与占比
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatStructureVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String dimValue;
    private String dimName;
    private BigDecimal current = BigDecimal.ZERO;
    private BigDecimal compareValue = BigDecimal.ZERO;
    private BigDecimal currentPercent;
    private BigDecimal comparePercent;
    /** 占比变化（百分点） */
    private BigDecimal percentDelta;
}
