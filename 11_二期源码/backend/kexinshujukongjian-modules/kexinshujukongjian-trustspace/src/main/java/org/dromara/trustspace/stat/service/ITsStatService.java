package org.dromara.trustspace.stat.service;

import org.dromara.trustspace.stat.domain.bo.TsStatQueryBo;
import org.dromara.trustspace.stat.domain.bo.TsStatTargetBo;
import org.dromara.trustspace.stat.domain.vo.TsStatDistributionVo;
import org.dromara.trustspace.stat.domain.vo.TsStatGrowthVo;
import org.dromara.trustspace.stat.domain.vo.TsStatOverviewVo;
import org.dromara.trustspace.stat.domain.vo.TsStatRebuildVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTargetVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopItemVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTopicVo;
import org.dromara.trustspace.stat.domain.vo.TsStatTrendPointVo;

import java.time.LocalDate;
import java.util.List;

/**
 * 经营分析服务（P21 总览 / P22 专题 / P23 增长 / 日汇总重算）
 * <p>
 * 数据口径：订单数 / 交易额只经 Phase1OrderGateway 写入 ts_stat_daily，读取一律取 ts_stat_daily / ts_stat_dim_daily；
 * 空间范围：管理员（superadmin / ts_admin / ts_operator）可传 spaceId=0 或省略表示全部空间，其他角色强制本空间且须有访问权限。
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsStatService {

    /** P21 指标卡 + 环比 */
    TsStatOverviewVo overview(TsStatQueryBo bo);

    /** 趋势（granularity=DAY|WEEK|MONTH；缺日补零） */
    List<TsStatTrendPointVo> trend(TsStatQueryBo bo);

    /** 分布（dim=INDUSTRY|REGION） */
    List<TsStatDistributionVo> distribution(TsStatQueryBo bo);

    /** 排行（type=PRODUCT|PARTNER，limit ≤50） */
    List<TsStatTopItemVo> top(TsStatQueryBo bo);

    /** P22 专题（topic=TRADE|DEMAND|PARTNER|PRODUCT × dim=INDUSTRY|REGION|TYPE|TIME，limit ≤50） */
    TsStatTopicVo topic(TsStatQueryBo bo);

    /** P23 增长（metric × compare=YOY|MOM；含目标达成 / 曲线 / 贡献度 / 结构） */
    TsStatGrowthVo growth(TsStatQueryBo bo);

    /** 目标列表：spaceId（0 全部）+ periodType + periodValue 前缀（如 2026） */
    List<TsStatTargetVo> listTarget(Long spaceId, String periodType, String periodPrefix);

    /** 目标保存（按 空间 + 周期类型 + 周期值 + 指标 upsert），返回 targetId */
    Long saveTarget(TsStatTargetBo bo);

    /** 重算指定日期（delete-then-insert，仅该日期；date ≤ 今天且 ≥ 今天 - 365） */
    TsStatRebuildVo rebuild(LocalDate date);
}
