package org.dromara.trustspace.shelf.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import io.github.linpeilie.annotations.AutoMapper;
import org.dromara.common.excel.annotation.ExcelDictFormat;
import org.dromara.common.excel.convert.ExcelDictConvert;
import lombok.Data;
import org.dromara.trustspace.shelf.domain.TsShelfApply;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 上下架申请 Vo
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = TsShelfApply.class)
public class TsShelfApplyVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long applyId;
    @ExcelProperty(value = "申请单号")
    private String applyNo;
    private Long spaceId;
    @ExcelProperty(value = "对象类型", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_shelf_obj_type")
    private String objType;
    private Long objId;
    @ExcelProperty(value = "对象编码")
    private String objCode;
    @ExcelProperty(value = "对象名称")
    private String objName;
    @ExcelProperty(value = "资源分类")
    private String objCategory;
    @ExcelProperty(value = "来源部门")
    private String sourceDept;
    private Long subjectId;
    @ExcelProperty(value = "提供方主体")
    private String subjectName;
    @ExcelProperty(value = "产品版本")
    private String productVersion;
    @ExcelProperty(value = "申请类型", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_apply_type")
    private String applyType;
    @ExcelProperty(value = "上架说明")
    private String shelfDesc;
    private Long applicantId;
    @ExcelProperty(value = "申请人")
    private String applicantName;
    @ExcelProperty(value = "联系电话")
    private String applicantPhone;
    @ExcelProperty(value = "审批状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_audit_status")
    private String auditStatus;
    private Long auditUserId;
    @ExcelProperty(value = "审批人")
    private String auditUserName;
    @ExcelProperty(value = "审批时间")
    private Date auditTime;
    @ExcelProperty(value = "审批意见")
    private String auditRemark;
    @ExcelProperty(value = "申请时间")
    private Date applyTime;
    private Date createTime;
}
