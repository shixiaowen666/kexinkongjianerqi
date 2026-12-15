package org.dromara.trustspace.reslib.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.util.Date;
import java.util.List;

/**
 * 数据资源目录查询条件（P08）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsResourceQueryBo {
    /** 资源名称 / 业务含义，右模糊，≤50 */
    private String keyword;
    /** DATASET / API / FILE，多选 */
    private List<String> types;
    private String categoryL1;
    private String categoryL2;
    private String sourceDept;
    /** PUBLIC / INTERNAL / SENSITIVE / CORE，多选 */
    private List<String> securityLevels;
    private String dataScale;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date updateFrom;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date updateTo;
    /** visitCount / updateTime / resourceName */
    private String orderBy;
    private Boolean asc;
}
