package org.dromara.trustspace.demand.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 需求关联方案（来自 W3 reslib `POST /trustspace/reslib/solution/{id}/reference?demandId` 写入的 ts_solution_ref，只读汇总）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandRefSolutionVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long refId;
    private Long solutionId;
    private String solutionNo;
    private String solutionName;
    private String industryCode;
    private String industryName;
    private String sceneSummary;
    private String publishStatus;
    private String ownerName;
    private Long refUserId;
    private String refUserName;
    private Date refTime;
}
