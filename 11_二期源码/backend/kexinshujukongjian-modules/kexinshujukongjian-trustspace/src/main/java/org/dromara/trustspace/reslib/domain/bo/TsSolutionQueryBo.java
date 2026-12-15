package org.dromara.trustspace.reslib.domain.bo;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import java.util.Date;
import java.util.List;

/**
 * 场景解决方案查询条件（P12）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsSolutionQueryBo {
    /** 方案名称 / 附件名 */
    private String keyword;
    private List<String> industryCodes;
    private List<String> statusList;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date updateFrom;
    @DateTimeFormat(pattern = "yyyy-MM-dd")
    private Date updateTo;
    /** 按关联产品 / 资源名反查 */
    private String relObjName;
    private Boolean mineOnly;
}
