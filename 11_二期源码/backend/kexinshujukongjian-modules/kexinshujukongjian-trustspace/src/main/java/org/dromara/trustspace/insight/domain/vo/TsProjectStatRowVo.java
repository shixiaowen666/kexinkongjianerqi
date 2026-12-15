package org.dromara.trustspace.insight.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * 项目统计明细行（P16 延期 / 风险清单 + Excel 导出）
 * <p>
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
public class TsProjectStatRowVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long projectId;
    @ExcelProperty(value = "项目编号")
    private String projectNo;
    @ExcelProperty(value = "项目名称")
    private String projectName;
    @ExcelProperty(value = "客户名称")
    private String customerName;
    @ExcelProperty(value = "关联订单号")
    private String orderNo;
    private String industryCode;
    @ExcelProperty(value = "行业")
    private String industryName;
    @ExcelProperty(value = "地市")
    private String regionCity;
    @ExcelProperty(value = "签约金额（元）")
    private BigDecimal signAmount;
    private String projectStatus;
    @ExcelProperty(value = "项目状态")
    private String projectStatusName;
    @ExcelProperty(value = "进度（%）")
    private Integer progress;
    @ExcelProperty(value = "计划开始")
    private LocalDate planStartDate;
    @ExcelProperty(value = "计划结束")
    private LocalDate planEndDate;
    @ExcelProperty(value = "实际结束")
    private LocalDate actualEndDate;
    /** 逾期天数：today − plan_end（未结项且已超期）；已结项取 actual_end − plan_end（≤0 为按期） */
    @ExcelProperty(value = "逾期天数")
    private Long overdueDays;
    /** 是否延期（非终态 且 plan_end < today；待与 W5 R4 口径对齐） */
    @ExcelProperty(value = "是否延期")
    private String delayedText;
    private Boolean delayed;
    @ExcelProperty(value = "风险标记")
    private String riskText;
    private Boolean risk;
    private String riskDesc;
    private Long ownerUserId;
    @ExcelProperty(value = "负责人")
    private String ownerName;
    private Long ownerDeptId;
    @ExcelProperty(value = "所属部门")
    private String ownerDeptName;
    @ExcelProperty(value = "里程碑")
    private String milestoneText;
    private Integer milestoneTotal;
    private Integer milestoneDone;
}
