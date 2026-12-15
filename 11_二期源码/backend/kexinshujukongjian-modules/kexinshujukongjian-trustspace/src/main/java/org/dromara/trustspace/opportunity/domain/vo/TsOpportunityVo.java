package org.dromara.trustspace.opportunity.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import cn.idev.excel.annotation.format.DateTimeFormat;
import cn.idev.excel.annotation.format.NumberFormat;
import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.common.excel.annotation.ExcelDictFormat;
import org.dromara.common.excel.convert.ExcelDictConvert;
import org.dromara.trustspace.opportunity.domain.TsOpportunity;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 商机视图对象（列表 / 看板 / 详情共用）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = TsOpportunity.class)
public class TsOpportunityVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long opportunityId;
    @ExcelProperty(value = "商机编号")
    private String opportunityNo;
    @ExcelProperty(value = "商机名称")
    private String opportunityName;
    private Long clueId;
    @ExcelProperty(value = "来源线索编号")
    private String clueNo;
    private Long demandId;
    @ExcelProperty(value = "客户名称")
    private String customerName;
    @ExcelProperty(value = "行业", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_industry")
    private String industryCode;
    private String industryName;
    @ExcelProperty(value = "阶段", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_opp_stage")
    private String stage;
    @ExcelProperty(value = "赢率%")
    private Integer winRate;
    @ExcelProperty(value = "预计金额(元)")
    @NumberFormat("#,##0.00")
    private BigDecimal expectedAmount;
    @ExcelProperty(value = "加权金额(元)")
    @NumberFormat("#,##0.00")
    private BigDecimal weightedAmount;
    @ExcelProperty(value = "预计签约日期")
    @DateTimeFormat("yyyy-MM-dd")
    private Date expectedSignDate;
    @ExcelProperty(value = "竞争对手")
    private String competitors;
    @ExcelProperty(value = "决策人")
    private String decisionMaker;
    @ExcelProperty(value = "决策人职务")
    private String decisionTitle;
    /** 逗号分隔的产品 ID 快照 */
    private String productIds;
    private Long ownerUserId;
    @ExcelProperty(value = "负责人")
    private String ownerName;
    private Long ownerDeptId;
    @ExcelProperty(value = "负责人部门")
    private String ownerDeptName;
    @ExcelProperty(value = "关联订单")
    private String orderNo;
    private Long orderId;
    @ExcelProperty(value = "输单原因", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_lose_reason")
    private String loseReason;
    @ExcelProperty(value = "输单说明")
    private String loseDesc;
    @ExcelProperty(value = "签约金额(元)")
    @NumberFormat("#,##0.00")
    private BigDecimal signAmount;
    @ExcelProperty(value = "签约日期")
    @DateTimeFormat("yyyy-MM-dd")
    private Date signDate;
    @ExcelProperty(value = "最近推进时间")
    @DateTimeFormat("yyyy-MM-dd HH:mm")
    private Date lastPushTime;
    private Long createBy;
    @ExcelProperty(value = "创建人")
    private String createByName;
    @ExcelProperty(value = "创建时间")
    @DateTimeFormat("yyyy-MM-dd HH:mm")
    private Date createTime;
    private Date updateTime;

    /** 赢单后自动生成的项目 */
    private Long projectId;
    @ExcelProperty(value = "生成项目编号")
    private String projectNo;
    /** 当前阶段停留天数 */
    @ExcelProperty(value = "阶段停留天数")
    private Integer stageDays;
    /** 当前登录人是否可操作（编辑 / 推进 / 赢输单） */
    private Boolean canEdit;
    /** 详情：协同人（含 OWNER） */
    private List<TsOpportunityMemberVo> members;
    /** 详情：阶段变更历史 */
    private List<TsOpportunityStageLogVo> stageLogs;
}
