package org.dromara.trustspace.reslib.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.reslib.domain.bo.TsSolutionBo;
import org.dromara.trustspace.reslib.domain.bo.TsSolutionQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsSolutionVo;

import java.util.List;

/**
 * 场景解决方案（P12/P13）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsSolutionService {

    TableDataInfo<TsSolutionVo> page(TsSolutionQueryBo bo, PageQuery pageQuery);

    /** 已发布方案（门户 / 需求引用选择用） */
    List<TsSolutionVo> listPublished(String industryCode, Integer limit);

    TsSolutionVo detail(Long solutionId);

    Long add(TsSolutionBo bo);

    void edit(TsSolutionBo bo);

    void publish(Long solutionId);

    void offline(Long solutionId);

    /** 仅草稿可删 */
    void remove(Long solutionId);

    /** 引用到需求（写 ts_solution_ref，不改方案） */
    Long reference(Long solutionId, Long demandId);
}
