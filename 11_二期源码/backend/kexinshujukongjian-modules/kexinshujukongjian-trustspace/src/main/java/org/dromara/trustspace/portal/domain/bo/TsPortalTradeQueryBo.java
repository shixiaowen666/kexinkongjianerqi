package org.dromara.trustspace.portal.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 交易大厅筛选入参（左侧筛选：对象类型 / 子类型 / 价格区间 / 更新频率 / 排序）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalTradeQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** PRODUCT / RESOURCE；空 = 全部 */
    private String objType;
    /** 产品 API/DATASET/REPORT/MODEL；资源 API/DATASET/FILE */
    private String subType;
    /** FIXED / NEGOTIABLE */
    private String priceType;
    private BigDecimal priceMin;
    private BigDecimal priceMax;
    /** 资源更新频率（实时/每日/每周/每月/每季度） */
    private String updateFreq;
    /** HOT / ACTIVE / NEW */
    private String heatTag;
    private Long subjectId;
    private String keyword;
    /** hot（默认，交易量）/ new（上架时间）/ visit（访问量）/ priceAsc / priceDesc */
    private String orderBy;
}
