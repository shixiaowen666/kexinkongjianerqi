package org.dromara.trustspace.space.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.common.excel.annotation.ExcelDictFormat;
import org.dromara.common.excel.convert.ExcelDictConvert;
import org.dromara.trustspace.space.domain.TsSpace;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 子空间视图对象（列表 / 详情 / 导出）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = TsSpace.class)
public class TsSpaceVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @ExcelProperty(value = "空间ID")
    private Long spaceId;
    @ExcelProperty(value = "空间名称")
    private String spaceName;
    @ExcelProperty(value = "空间编码")
    private String spaceCode;
    @ExcelProperty(value = "所属行业", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_industry")
    private String industryCode;
    /** 所属行业中文名 */
    private String industryName;
    private String templateCode;
    @ExcelProperty(value = "门户地址")
    private String portalUrl;
    private Long ownerUserId;
    @ExcelProperty(value = "空间负责人")
    private String ownerName;
    /** 掩码后手机号 */
    @ExcelProperty(value = "负责人手机号")
    private String ownerPhone;
    @ExcelProperty(value = "运营主体")
    private String operatorSubject;
    private String intro;
    private String positioning;
    private String mainSources;
    private String themeColor;
    @ExcelProperty(value = "状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_space_status")
    private String status;
    @ExcelProperty(value = "审批状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_approve_status")
    private String approveStatus;
    private String approveRemark;
    private String progressPortal;
    private String progressCenter;
    private String progressShelf;
    /** 建设进度 0–3 */
    @ExcelProperty(value = "建设进度(已完成项)")
    private Integer progressCount;
    private Date effectiveTime;
    private Date disableTime;
    private Long createBy;
    @ExcelProperty(value = "创建人")
    private String createByName;
    @ExcelProperty(value = "创建时间")
    private Date createTime;
    private Date updateTime;
    private String remark;
}
