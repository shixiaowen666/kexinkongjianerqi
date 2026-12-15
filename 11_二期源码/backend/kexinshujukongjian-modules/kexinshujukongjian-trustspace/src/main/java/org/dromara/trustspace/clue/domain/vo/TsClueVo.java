package org.dromara.trustspace.clue.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import cn.idev.excel.annotation.format.DateTimeFormat;
import cn.idev.excel.annotation.format.NumberFormat;
import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.common.excel.annotation.ExcelDictFormat;
import org.dromara.common.excel.convert.ExcelDictConvert;
import org.dromara.trustspace.clue.domain.TsClue;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 线索视图对象（列表 / 详情共用；列表中联系电话脱敏，详情查看完整号码走 SensitiveLog 留痕）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = TsClue.class)
public class TsClueVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long clueId;
    @ExcelProperty(value = "线索编号")
    private String clueNo;
    @ExcelProperty(value = "线索名称")
    private String clueName;
    @ExcelProperty(value = "客户名称")
    private String customerName;
    @ExcelProperty(value = "来源", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_clue_source")
    private String clueSource;
    private Long referrerPartnerId;
    @ExcelProperty(value = "推荐伙伴")
    private String referrerPartnerName;
    @ExcelProperty(value = "行业", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_industry")
    private String industryCode;
    private String industryName;
    @ExcelProperty(value = "联系人")
    private String contactName;
    @ExcelProperty(value = "联系人职务")
    private String contactTitle;
    /** 列表中脱敏；详情接口 plain=true 返回完整 */
    @ExcelProperty(value = "联系电话")
    private String contactPhone;
    @ExcelProperty(value = "需求意向")
    private String intention;
    @ExcelProperty(value = "预算(元)")
    @NumberFormat("#,##0.00")
    private BigDecimal budget;
    @ExcelProperty(value = "预计成交日期")
    @DateTimeFormat("yyyy-MM-dd")
    private Date expectedDealDate;
    private Long ownerUserId;
    @ExcelProperty(value = "负责人")
    private String ownerName;
    private Long ownerDeptId;
    @ExcelProperty(value = "负责人部门")
    private String ownerDeptName;
    @ExcelProperty(value = "等级", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_clue_level")
    private String clueLevel;
    @ExcelProperty(value = "状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_clue_status")
    private String clueStatus;
    @ExcelProperty(value = "跟进次数")
    private Integer followCount;
    @ExcelProperty(value = "最近跟进时间")
    @DateTimeFormat("yyyy-MM-dd HH:mm")
    private Date lastFollowTime;
    @ExcelProperty(value = "下次跟进时间")
    @DateTimeFormat("yyyy-MM-dd HH:mm")
    private Date nextFollowTime;
    private Long demandId;
    private Long opportunityId;
    @ExcelProperty(value = "转化商机编号")
    private String opportunityNo;
    @ExcelProperty(value = "失效原因")
    private String invalidReason;
    private Long createBy;
    @ExcelProperty(value = "登记人")
    private String createByName;
    @ExcelProperty(value = "登记时间")
    @DateTimeFormat("yyyy-MM-dd HH:mm")
    private Date createTime;
    private Date updateTime;

    /** 未跟进天数（以最近跟进时间或登记时间起算） */
    @ExcelProperty(value = "未跟进天数")
    private Integer idleDays;
    /** 超期等级：NONE / WARN（≥7 天）/ DANGER（≥15 天），仅 PENDING/FOLLOWING 计算 */
    private String overdueLevel;
    /** 当前登录人可编辑 / 可跟进 */
    private Boolean canEdit;
    /** 跟进记录（详情，最近 30 条） */
    private List<TsClueFollowVo> follows;
}
