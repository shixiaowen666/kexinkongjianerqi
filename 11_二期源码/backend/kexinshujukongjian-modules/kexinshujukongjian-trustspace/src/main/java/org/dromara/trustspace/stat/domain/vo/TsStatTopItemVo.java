package org.dromara.trustspace.stat.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 排行项（Top N 产品 / 伙伴 / 专题行）；同时作为 P22 导出 Excel 的行对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
public class TsStatTopItemVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @ExcelProperty(value = "排名")
    private Integer rank;
    /** 对象 ID（产品 ID / 伙伴 ID）或维度值 */
    @ExcelProperty(value = "编码 / ID")
    private String objId;
    @ExcelProperty(value = "名称")
    private String objName;
    @ExcelProperty(value = "所属空间")
    private String spaceName;
    private Long spaceId;
    private String industryCode;
    @ExcelProperty(value = "订单数")
    private Long orderCount = 0L;
    @ExcelProperty(value = "交易额（元）")
    private BigDecimal orderAmount = BigDecimal.ZERO;
    @ExcelProperty(value = "需求数")
    private Long demandCount = 0L;
    @ExcelProperty(value = "伙伴数")
    private Long partnerCount = 0L;
    /** 占比（%，按主指标） */
    @ExcelProperty(value = "占比（%）")
    private BigDecimal percent;
    /** 累计占比（帕累托） */
    private BigDecimal cumPercent;
    /** 上一周期主指标值（topic sortBy=MOM 时填充） */
    private BigDecimal prevValue;
    /** 环比增幅 %（上期为 0 时 null） */
    private BigDecimal momRate;
}
