package org.dromara.trustspace.workbench.domain.vo;

import lombok.Data;
import org.dromara.trustspace.common.domain.vo.TsTodoVo;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.List;

/**
 * 生态管理端工作台（P01）：业务核心指标（含环比）+ 新增趋势 + 待办 Top10
 * 数据范围：管理员全量；部门负责人本部门；客户经理本人
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class EcoWorkbenchVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    /** SELF / DEPT / ALL */
    private String scope;
    /** clue / opportunity / won / oppAmount / signAmount / convertRate / winRate / demandUnclaimed / projectActive */
    private List<MetricVo> metrics;
    /** 按日：线索新增数 / 签约额 */
    private List<TrendPointVo> trend;
    private List<TsTodoVo> todos;
    private long todoTotal;
}
