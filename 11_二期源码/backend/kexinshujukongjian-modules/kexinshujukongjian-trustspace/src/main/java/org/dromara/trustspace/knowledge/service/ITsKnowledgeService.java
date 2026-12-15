package org.dromara.trustspace.knowledge.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.knowledge.domain.bo.TsKnowledgeBo;
import org.dromara.trustspace.knowledge.domain.bo.TsKnowledgeQueryBo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgePublicVo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgeTreeVo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgeVo;

import java.util.List;

/**
 * 知识体系支撑服务（P07：9 栏目知识树 / 发布编辑 / 置顶 ≤3 / 阅读量）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsKnowledgeService {

    /** 全局置顶上限 */
    int MAX_TOP = 3;

    TableDataInfo<TsKnowledgeVo> page(TsKnowledgeQueryBo bo, PageQuery pageQuery);

    /** 9 栏目树（固定顺序 + 计数） */
    List<TsKnowledgeTreeVo> tree();

    /** 详情（含正文 / 附件；countRead=true 时阅读量 +1 并写 ts_visit_log KNOWLEDGE） */
    TsKnowledgeVo getById(Long knowledgeId, boolean countRead);

    /** 置顶列表（门户 / 首页用，≤3） */
    List<TsKnowledgeVo> listTop();

    Long add(TsKnowledgeBo bo);

    void edit(TsKnowledgeBo bo);

    /** 发布（DRAFT → PUBLISHED）/ 取消发布 */
    void publish(Long knowledgeId, boolean publish);

    /** 置顶 / 取消置顶（置顶时校验全局 ≤3） */
    void top(Long knowledgeId, boolean top);

    void remove(Long knowledgeId);

    // ------------------------------------------------------------------ 门户匿名只读（契约冻结）

    /** 门户公开列表：仅 PUBLISHED，置顶优先 → 生效日期 / 更新时间倒序；category 为空取全部；limit 1–20 */
    List<TsKnowledgePublicVo> publicList(Long spaceId, String category, Integer limit);

    /** 门户公开详情：仅 PUBLISHED，阅读量 +1 并写 ts_visit_log(KNOWLEDGE, spaceId) */
    TsKnowledgePublicVo publicGet(Long knowledgeId, Long spaceId);
}
