package org.dromara.trustspace.workbench.domain.vo;

import lombok.Data;
import org.dromara.trustspace.common.domain.vo.TsTodoVo;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.List;

/**
 * 行业空间端工作台（P01）：空间头 + 指标卡 + 交易趋势 + 待办 Top10
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class SpaceWorkbenchVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long spaceId;
    private String spaceName;
    private String spaceCode;
    private String industryCode;
    private String themeColor;
    private String spaceStatus;
    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    /** shelfResource / shelfProduct / pendingShelf / orderCount / orderAmount / newDemand / partner */
    private List<MetricVo> metrics;
    private List<TrendPointVo> trend;
    private List<TsTodoVo> todos;
    private long todoTotal;
}
