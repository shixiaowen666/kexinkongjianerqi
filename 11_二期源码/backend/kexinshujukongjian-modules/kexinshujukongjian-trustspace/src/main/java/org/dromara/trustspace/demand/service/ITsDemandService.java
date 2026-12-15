package org.dromara.trustspace.demand.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.demand.domain.bo.*;
import org.dromara.trustspace.demand.domain.vo.TsDemandVo;
import org.dromara.trustspace.demand.domain.vo.TsMatchLogVo;

import java.util.List;
import java.util.Map;

/**
 * 需求域服务（P02 需求库 / P03 需求超市 / 需求匹配 / 转线索 / 发布到需求超市）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsDemandService {

    /** 需求库分页（数据权限：管理员 / 操作员全部；客户经理 / 部门负责人 本部门归属·本部门认领·本人录入·本人认领） */
    TableDataInfo<TsDemandVo> page(TsDemandQueryBo bo, PageQuery pageQuery);

    /** 需求超市分页：tab=UNCLAIMED 待认领（按部门）/ CLAIMED 已认领 / MINE 我认领的 */
    TableDataInfo<TsDemandVo> marketPage(TsDemandQueryBo bo, PageQuery pageQuery);

    /** 需求库统计卡（当前数据权限范围内按状态计数） */
    Map<String, Long> stats(TsDemandQueryBo bo);

    /** 详情（含跟进 / 认领 / 最近匹配 / 附件；手机号脱敏） */
    TsDemandVo getById(Long demandId);

    /** 业务员录入（STAFF）：saveAsDraft=true 存草稿，否则直接进入待认领 */
    Long add(TsDemandBo bo);

    /** 门户发布（PORTAL）：自动进入待认领队列并生成部门待办；供 W2 门户端复用 */
    Long createFromPortal(TsDemandBo bo);

    /** F-15：门户登录用户发布需求 = createFromPortal + 立即申请上架需求超市（ts_demand_shelf AUDITING + 管理员待办），返回 demandId */
    Long portalPublish(TsDemandBo bo);

    /** F-15：本人（publish_user_id = 当前用户）在该空间发布的需求，含超市审核 / 上架状态 */
    java.util.List<org.dromara.trustspace.demand.domain.vo.TsDemandMineVo> portalMine(Long spaceId);

    void edit(TsDemandBo bo);

    /** 删除草稿 */
    void removeDraft(Long demandId);

    Long follow(TsDemandFollowBo bo);

    void claim(TsDemandActionBo bo);

    void release(TsDemandActionBo bo);

    void close(TsDemandActionBo bo);

    /** 发布到需求超市：写 ts_demand_shelf(PENDING/AUDITING) + 管理员待办；审核由 W1 完成 */
    Long publish(TsDemandPublishBo bo);

    /** 撤回发布（仅审核中、本人或管理员） */
    void withdrawPublish(Long demandId);

    /** 执行规则匹配并写 ts_match_log，返回本次结果 */
    TsMatchLogVo match(Long demandId);

    /** 匹配历史（倒序，≤20） */
    List<TsMatchLogVo> matchHistory(Long demandId);

    /** 转为线索：写 ts_clue 并回填 demand.clue_id，返回 clueId */
    Long toClue(TsDemandToClueBo bo);

    /** 查看联系人手机号明文（留痕） */
    String viewContactPhone(Long demandId);
}
