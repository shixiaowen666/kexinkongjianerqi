package org.dromara.trustspace.partner.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.common.excel.annotation.ExcelDictFormat;
import org.dromara.common.excel.convert.ExcelDictConvert;
import org.dromara.trustspace.partner.domain.TsPartner;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 伙伴档案视图对象（列表 / 导出脱敏；详情 4 页签：基本 / 资质 / 合作记录 / 评级流水）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = TsPartner.class)
public class TsPartnerVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long partnerId;
    @ExcelProperty(value = "伙伴编号")
    private String partnerNo;
    private Long spaceId;
    private String spaceName;
    private Long subjectId;
    @ExcelProperty(value = "伙伴名称")
    private String partnerName;
    private String displayName;
    @ExcelProperty(value = "统一社会信用代码")
    private String creditCode;
    @ExcelProperty(value = "主体类型", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_subject_type")
    private String subjectType;
    @ExcelProperty(value = "身份")
    private String roles;
    @ExcelProperty(value = "所属行业")
    private String industryCodes;
    private String industryNames;
    @ExcelProperty(value = "能力标签")
    private String capabilityTags;
    @ExcelProperty(value = "伙伴分级", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_partner_level")
    private String partnerLevel;
    @ExcelProperty(value = "合作状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_coop_status")
    private String coopStatus;
    @ExcelProperty(value = "合作开始")
    private Date coopStartDate;
    private Date lastCoopTime;
    private Long managerUserId;
    @ExcelProperty(value = "客户经理")
    private String managerName;
    private String legalPerson;
    @ExcelProperty(value = "联系人")
    private String contactName;
    @ExcelProperty(value = "联系电话")
    private String contactPhone;
    @ExcelProperty(value = "联系邮箱")
    private String contactEmail;
    private String registerAddress;
    @ExcelProperty(value = "所在城市")
    private String regionCity;
    private BigDecimal registerCapital;
    private Date establishDate;
    private String businessScope;
    private String capabilityDesc;
    private String intro;
    private Long logoOssId;
    @ExcelProperty(value = "服务评分")
    private BigDecimal ratingScore;
    @ExcelProperty(value = "资质状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_qual_status")
    private String qualStatus;
    @ExcelProperty(value = "资质到期日")
    private Date qualExpireDate;
    private Long accountUserId;
    private String accountUserName;
    private String remark;
    private Long createBy;
    private Date createTime;
    private Date updateTime;
    /** 详情页签 */
    private List<TsPartnerQualificationVo> qualifications;
    private List<TsPartnerCoopLogVo> coopLogs;
    private List<TsPartnerLevelLogVo> levelLogs;
}
