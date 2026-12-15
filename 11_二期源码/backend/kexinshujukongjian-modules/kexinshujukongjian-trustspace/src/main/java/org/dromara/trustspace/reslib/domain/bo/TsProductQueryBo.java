package org.dromara.trustspace.reslib.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 数据产品目录查询条件（P10）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsProductQueryBo {
    private String keyword;
    private String industryCode;
    /** API / DATASET / REPORT / SERVICE，多选 */
    private List<String> deliveryModes;
    private Long subjectId;
    private BigDecimal priceMin;
    private BigDecimal priceMax;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date updateFrom;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date updateTo;
    /** HOT / ACTIVE / NEW 快捷筛选（按当前空间绑定） */
    private String heatTag;
    /** tradeCount / price / updateTime */
    private String orderBy;
    private Boolean asc;
}
