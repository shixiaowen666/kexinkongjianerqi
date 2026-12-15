package org.dromara.trustspace.insight.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 供需缺口（按行业）：缺口 = 需求数 − 在架产品数
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsInsightGapVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private String industryCode;
    private String industryName;
    private String color;
    /** 有效需求数（未关闭、未删除） */
    private Long demandCount;
    /** 在架产品数（ts_shelf_item PRODUCT ON，按空间行业归并） */
    private Long shelfProductCount;
    /** 在架资源数 */
    private Long shelfResourceCount;
    /** 缺口 = demandCount − shelfProductCount */
    private Long gap;
    /** SHORT 供给不足 / BALANCED 均衡 / SURPLUS 供给充足 */
    private String level;
}
