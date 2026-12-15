package org.dromara.trustspace.project.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 项目列表查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 项目名称 / 客户 / 编号 / 订单号 */
    private String keyword;
    private List<String> statusList;
    private Long ownerUserId;
    private Date planEndFrom;
    private Date planEndTo;
    /** 仅风险项目 */
    private Boolean riskOnly;
    /** 快捷筛选：MINE / DEPT / OVERDUE（已超计划结束且未结项）/ ACCEPTING（待确认验收/结项） */
    private String quick;
}
