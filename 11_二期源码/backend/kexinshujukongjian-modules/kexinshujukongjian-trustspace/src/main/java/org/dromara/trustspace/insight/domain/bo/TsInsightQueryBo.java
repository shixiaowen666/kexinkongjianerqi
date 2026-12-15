package org.dromara.trustspace.insight.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;

/**
 * 需求洞察查询条件（周期 + 行业 + 空间 + 类型）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsInsightQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** TODAY / 7D / 30D / 90D / YEAR / CUSTOM，缺省 30D */
    private String period;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate start;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private LocalDate end;
    private String industryCode;
    private String demandType;
    private Long spaceId;
    /** 价格走势：指定一期产品（可空） */
    private Long productId;
    /** Top N（≤50，缺省 10） */
    private Integer top;
}
