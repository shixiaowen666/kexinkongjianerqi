package org.dromara.trustspace.shelf.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.util.Date;
import java.util.List;

/**
 * 在架对象查询（P07 上架管理）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsShelfItemQueryBo {
    private Long spaceId;
    /** RESOURCE / PRODUCT */
    private String objType;
    /** ON / OFF / AUDITING */
    private List<String> shelfStatusList;
    /** 对象名称 / 编码 */
    private String keyword;
    private Long subjectId;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date shelfFrom;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date shelfTo;
}
