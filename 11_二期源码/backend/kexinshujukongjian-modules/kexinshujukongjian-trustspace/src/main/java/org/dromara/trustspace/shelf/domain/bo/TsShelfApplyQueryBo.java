package org.dromara.trustspace.shelf.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.util.Date;
import java.util.List;

/**
 * 上下架申请查询
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsShelfApplyQueryBo {
    private Long spaceId;
    /** RESOURCE / PRODUCT */
    private String objType;
    /** ON / OFF */
    private String applyType;
    private List<String> auditStatusList;
    /** 对象名称 / 编码 / 申请单号 */
    private String keyword;
    private Long subjectId;
    private Boolean mineOnly;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date applyFrom;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date applyTo;
}
