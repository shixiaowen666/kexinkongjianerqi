package org.dromara.trustspace.opportunity.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.opportunity.domain.TsOpportunity;
import org.dromara.trustspace.opportunity.domain.bo.*;
import org.dromara.trustspace.opportunity.domain.vo.TsOpportunityVo;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;

import java.util.List;

/**
 * 商机服务
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsOpportunityService {

    TableDataInfo<TsOpportunityVo> page(TsOpportunityQueryBo bo, PageQuery pageQuery);

    /** 看板：按条件返回全部（≤100 条 / 阶段），前端按 stage 分组 */
    List<TsOpportunityVo> board(TsOpportunityQueryBo bo);

    List<TsOpportunityVo> listForExport(TsOpportunityQueryBo bo);

    TsOpportunityVo getById(Long opportunityId);

    TsOpportunity getEntity(Long opportunityId);

    Long add(TsOpportunityBo bo);

    void edit(TsOpportunityBo bo);

    /** 阶段推进 / 回退（仅 CONTACT/CONFIRM/QUOTE/NEGOTIATE 之间），写阶段日志 */
    void changeStage(TsOpportunityStageBo bo);

    /** 跟进（不改阶段） */
    void follow(TsOpportunityFollowBo bo);

    /** 设置协同人（全量覆盖） */
    void setMembers(TsOpportunityMemberBo bo);

    /** 关联一期订单（不改阶段） */
    void linkOrder(TsOpportunityLinkOrderBo bo);

    /** 赢单：关联订单 + 回填 sign_date / sign_amount + 自动建项目；返回项目 ID */
    Long win(TsOpportunityWinBo bo);

    /** 输单（原因必填） */
    void lose(TsOpportunityLoseBo bo);

    /** 一期订单搜索（订单号 / 买方 / 产品名，≤20 条） */
    List<P1OrderDTO> searchOrders(String keyword);

    /** 线索转商机：由 ClueService 调用（同事务） */
    TsOpportunity createFromClue(org.dromara.trustspace.clue.domain.TsClue clue, org.dromara.trustspace.clue.domain.bo.TsClueConvertBo bo);
}
