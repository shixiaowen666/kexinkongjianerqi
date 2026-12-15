package org.dromara.trustspace.shelf.domain.vo;

import cn.idev.excel.annotation.ExcelIgnoreUnannotated;
import cn.idev.excel.annotation.ExcelProperty;
import io.github.linpeilie.annotations.AutoMapper;
import org.dromara.common.excel.annotation.ExcelDictFormat;
import org.dromara.common.excel.convert.ExcelDictConvert;
import lombok.Data;
import org.dromara.trustspace.shelf.domain.TsShelfItem;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 在架对象 Vo
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@ExcelIgnoreUnannotated
@AutoMapper(target = TsShelfItem.class)
public class TsShelfItemVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long itemId;
    private Long spaceId;
    @ExcelProperty(value = "对象类型", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_shelf_obj_type")
    private String objType;
    private Long objId;
    @ExcelProperty(value = "对象编码")
    private String objCode;
    @ExcelProperty(value = "对象名称")
    private String objName;
    private Long subjectId;
    @ExcelProperty(value = "提供方主体")
    private String subjectName;
    @ExcelProperty(value = "产品版本")
    private String productVersion;
    @ExcelProperty(value = "上架说明")
    private String shelfDesc;
    @ExcelProperty(value = "在架状态", converter = ExcelDictConvert.class)
    @ExcelDictFormat(dictType = "ts_shelf_status")
    private String shelfStatus;
    @ExcelProperty(value = "上架时间")
    private Date shelfTime;
    @ExcelProperty(value = "下架时间")
    private Date offTime;
    private Long shelfUserId;
    @ExcelProperty(value = "上架人")
    private String shelfUserName;
    private Long lastApplyId;
    /** F-5：最近一次申请摘要（列表回填，不入库）—— 行内「审核」/ 批量审批判断 lastAuditStatus == PENDING */
    private String lastApplyNo;
    private String lastApplyType;
    private String lastAuditStatus;
    private String lastApplicantName;
    private Date createTime;
}
