package org.dromara.trustspace.clue.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.clue.domain.TsClue;
import org.dromara.trustspace.clue.domain.bo.*;
import org.dromara.trustspace.clue.domain.vo.TsClueVo;

import java.util.List;

/**
 * 线索服务
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsClueService {

    TableDataInfo<TsClueVo> page(TsClueQueryBo bo, PageQuery pageQuery);

    List<TsClueVo> listForExport(TsClueQueryBo bo);

    /** 详情；plain=true 时返回完整联系电话并留痕 */
    TsClueVo getById(Long clueId, boolean plain);

    TsClue getEntity(Long clueId);

    Long add(TsClueBo bo);

    void edit(TsClueBo bo);

    /** 跟进：写跟进记录 + follow_count/last_follow_time/next_follow_time，PENDING → FOLLOWING */
    Long follow(TsClueFollowBo bo);

    /** 转商机：创建商机 + 线索 CONVERTED 并回链 opportunity_id；返回商机 ID */
    Long toOpportunity(TsClueConvertBo bo);

    /** 标记失效（原因必填） */
    void invalid(TsClueInvalidBo bo);

    /** 改派负责人（管理员 / 部门负责人） */
    void reassign(Long clueId, Long ownerUserId);

    /** 推荐伙伴选项（只读 ts_partner：partnerId / partnerName，≤20 条），供线索来源 PARTNER 选择 */
    List<java.util.Map<String, Object>> partnerOptions(String keyword);
}
