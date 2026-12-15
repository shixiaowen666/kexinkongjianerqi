package org.dromara.trustspace.insight.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * 多维分析看板（P13）：汇总 + 漏斗 + 维度分布 + 月度趋势
 * <p>
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsPerfBoardVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 数据范围：ALL / DEPT / SELF */
    private String scope;
    private String scopeName;
    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    /** 汇总行（含环比 / 转化率 / 赢单率） */
    private TsPerfRowVo total;
    /** 漏斗：线索 → 商机 → 方案报价 → 商务谈判 → 赢单（阶段按 ts_opp_stage 顺序，取期内创建商机当前阶段及以上累计） */
    private List<Map<String, Object>> funnel;
    /** 维度分布：INDUSTRY / REGION / STAGE / OWNER */
    private String dim;
    private List<TsPerfRowVo> rows;
    /** 月度趋势：label / oppCount / wonCount / signAmount */
    private List<Map<String, Object>> trend;
    /** 交叉表：行业 × 阶段 商机数 */
    private List<Map<String, Object>> cross;
    private BigDecimal targetAmount;
}
