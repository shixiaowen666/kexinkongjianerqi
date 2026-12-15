package org.dromara.trustspace.report.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 报告任务查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsReportTaskQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 编号 / 标题 */
    private String keyword;
    private List<String> templateCodes;
    private List<String> statusList;
    private String spaceScope;
    private Long spaceId;
    private Date createTimeFrom;
    private Date createTimeTo;
    /** 仅本人创建 */
    private Boolean mineOnly;
}
