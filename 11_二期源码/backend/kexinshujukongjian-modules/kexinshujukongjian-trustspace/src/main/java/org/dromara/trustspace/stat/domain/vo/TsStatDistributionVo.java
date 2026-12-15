package org.dromara.trustspace.stat.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 分布项（行业 / 区域 / 类型）：值 + 占比 + 下钻参数
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatDistributionVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 维度值：行业码 / 地市名 / 类型码 */
    private String dimValue;
    private String dimName;
    /** 行业维度附带主题色 */
    private String color;
    /** 行业维度附带空间 ID（下钻切空间用） */
    private Long spaceId;
    private Long orderCount = 0L;
    private BigDecimal orderAmount = BigDecimal.ZERO;
    private Long demandCount = 0L;
    private Long partnerCount = 0L;
    /** 占比（%，按 orderAmount；全 0 时按 orderCount） */
    private BigDecimal percent;
}
