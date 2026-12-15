package org.dromara.trustspace.news.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.news.domain.bo.TsSpaceNewsBo;
import org.dromara.trustspace.news.domain.bo.TsSpaceNewsQueryBo;
import org.dromara.trustspace.news.domain.vo.TsPortalNewsVo;
import org.dromara.trustspace.news.domain.vo.TsSpaceNewsVo;

import java.util.List;

/**
 * 子空间新闻服务（F-3）
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
public interface ITsSpaceNewsService {

    /** 管理端分页（不含正文；spaceId 为空取 X-Space-Id；校验空间访问权限） */
    TableDataInfo<TsSpaceNewsVo> page(TsSpaceNewsQueryBo bo, PageQuery pageQuery);

    /** 管理端详情（含正文；不计阅读量） */
    TsSpaceNewsVo getById(Long newsId);

    /** 新增（saveAsDraft=true 存草稿，否则直接发布） */
    Long add(TsSpaceNewsBo bo);

    /** 编辑（任意状态可改；saveAsDraft=true 回到草稿） */
    void edit(TsSpaceNewsBo bo);

    /** 发布 / 下线 */
    void publish(Long newsId, boolean publish);

    /** 置顶 / 取消置顶（同空间 ≤3） */
    void setTop(Long newsId, boolean top);

    /** 删除（逻辑删除；已发布需先下线） */
    void remove(Long newsId);

    // ---------------------------------------------------------------- 门户公开（匿名）

    /** 门户分页：仅 PUBLISHED，置顶优先、发布时间倒序，不含正文 */
    TableDataInfo<TsPortalNewsVo> portalPage(Long spaceId, String keyword, PageQuery pageQuery);

    /** 门户置顶 / 首页资讯：仅 PUBLISHED，limit ≤ 10 */
    List<TsPortalNewsVo> portalTop(Long spaceId, Integer limit);

    /** 门户详情：仅 PUBLISHED；阅读量 +1 并写 ts_visit_log(NEWS) */
    TsPortalNewsVo portalGet(Long spaceId, Long newsId);
}
