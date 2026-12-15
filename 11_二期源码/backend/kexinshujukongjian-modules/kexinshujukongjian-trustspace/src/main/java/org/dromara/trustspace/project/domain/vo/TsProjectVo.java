package org.dromara.trustspace.project.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import cn.idev.excel.annotation.format.DateTimeFormat;
import cn.idev.excel.annotation.format.NumberFormat;
import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.common.excel.annotation.ExcelDictFormat;
import org.dromara.common.excel.convert.ExcelDictConvert;
import org.dromara.trustspace.project.domain.TsProject;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 项目视图对象（列表 / 详情共用；详情含成员 / 里程碑 / 周报 / 交付物 / 纪要 / 验收记录）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = TsProject.class)
public class TsProjectVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long projectId;
    @ExcelProperty(value = "项目编号")
    private String projectNo;
    @ExcelProperty(value = "项目名称")
    private String projectName;
    private Long opportunityId;
    private Long orderId;
    @ExcelProperty(value = "一期订单号")
    private String orderNo;
    @ExcelProperty(value = "客户名称")
    private String customerName;
    @ExcelProperty(value = "签约金额(元)")
    @NumberFormat("#,##0.00")
    private BigDecimal signAmount;
    private Long ownerUserId;
    @ExcelProperty(value = "负责人")
    private String ownerName;
    private Long ownerDeptId;
    @ExcelProperty(value = "计划开始")
    @DateTimeFormat("yyyy-MM-dd")
    private Date planStartDate;
    @ExcelProperty(value = "计划结束")
    @DateTimeFormat("yyyy-MM-dd")
    private Date planEndDate;
    @ExcelProperty(value = "实际完成")
    @DateTimeFormat("yyyy-MM-dd")
    private Date actualEndDate;
    @ExcelProperty(value = "交付内容")
    private String deliveryContent;
    @ExcelProperty(value = "项目状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_project_status")
    private String projectStatus;
    @ExcelProperty(value = "进度%")
    private Integer progress;
    @ExcelProperty(value = "风险", converter = ExcelDictConvert.class)
    @ExcelDictFormat(readConverterExp = "0=否,1=是")
    private String riskFlag;
    @ExcelProperty(value = "风险说明")
    private String riskDesc;
    @ExcelProperty(value = "里程碑总数")
    private Integer milestoneTotal;
    @ExcelProperty(value = "里程碑完成")
    private Integer milestoneDone;
    @ExcelProperty(value = "验收状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(readConverterExp = "PENDING=待验收,PASS=已验收,REJECT=验收未过,CLOSING=待结项,CLOSED=已结项")
    private String acceptanceStatus;
    @ExcelProperty(value = "结项/终止说明")
    private String closeDesc;
    @ExcelProperty(value = "结项时间")
    @DateTimeFormat("yyyy-MM-dd HH:mm")
    private Date closeTime;
    private Long createBy;
    @ExcelProperty(value = "创建人")
    private String createByName;
    @ExcelProperty(value = "创建时间")
    @DateTimeFormat("yyyy-MM-dd HH:mm")
    private Date createTime;
    private Date updateTime;

    @ExcelProperty(value = "负责人部门")
    private String ownerDeptName;
    @ExcelProperty(value = "来源商机编号")
    private String opportunityNo;
    /** 距计划结束剩余天数（负数 = 已超期） */
    @ExcelProperty(value = "剩余天数")
    private Integer remainDays;
    /** 已超计划结束且未 CLOSED/TERMINATED */
    private Boolean overdue;
    /** 当前登录人可写（负责人 / 成员 / 本部门负责人 / 管理员 且 非只读态） */
    private Boolean canEdit;
    /** 当前登录人可确认验收 / 结项（ts_dept_leader 或 ADMIN_LIKE 且存在待确认记录） */
    private Boolean canConfirm;
    /** 本周年周 yyyyWww（前端周报表单默认值） */
    private String currentYearWeek;
    private List<TsProjectMemberVo> members;
    private List<TsProjectMilestoneVo> milestones;
    private List<TsProjectWeeklyVo> weeklies;
    private List<TsProjectDeliverableVo> deliverables;
    private List<TsProjectMinutesVo> minutes;
    private List<TsProjectAcceptanceVo> acceptances;
}
