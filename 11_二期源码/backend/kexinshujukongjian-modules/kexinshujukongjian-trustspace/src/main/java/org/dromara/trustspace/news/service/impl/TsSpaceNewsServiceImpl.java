package org.dromara.trustspace.news.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.OssService;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.news.domain.TsSpaceNews;
import org.dromara.trustspace.news.domain.bo.TsSpaceNewsBo;
import org.dromara.trustspace.news.domain.bo.TsSpaceNewsQueryBo;
import org.dromara.trustspace.news.domain.vo.TsPortalNewsVo;
import org.dromara.trustspace.news.domain.vo.TsSpaceNewsVo;
import org.dromara.trustspace.news.mapper.TsSpaceNewsMapper;
import org.dromara.trustspace.news.service.ITsSpaceNewsService;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.regex.Pattern;

/**
 * 子空间新闻实现（F-3 / Q-F3）
 * <p>
 * 规则：按 space_id 隔离；管理员 / 操作员可操作任意空间，其余角色须为该空间负责人 / 创建人 / 成员（spaceService.checkAccess）；
 * 直接发布无审核；同空间置顶 ≤3；正文 sanitize（script / iframe / on* / javascript:）；门户只读 PUBLISHED，详情阅读量 +1 并写访问留痕 NEWS。
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsSpaceNewsServiceImpl implements ITsSpaceNewsService {

    public static final String STATUS_DRAFT = "DRAFT";
    public static final String STATUS_PUBLISHED = "PUBLISHED";
    public static final String STATUS_OFFLINE = "OFFLINE";
    private static final int MAX_TOP = 3;
    private static final int PORTAL_TOP_MAX = 10;
    private static final Pattern UNSAFE_HTML = Pattern.compile("(?is)<\\s*(script|iframe|object|embed|link|meta|style)[^>]*>.*?<\\s*/\\s*\\1\\s*>|<\\s*(script|iframe|object|embed|link|meta)[^>]*/?>|\\son\\w+\\s*=\\s*(\"[^\"]*\"|'[^']*'|[^\\s>]+)|javascript:");

    private final TsSpaceNewsMapper mapper;
    private final ITsSpaceService spaceService;
    private final UserService userService;
    private final OssService ossService;
    private final SensitiveLogService sensitiveLogService;

    // ---------------------------------------------------------------- 管理端

    @Override
    public TableDataInfo<TsSpaceNewsVo> page(TsSpaceNewsQueryBo bo, PageQuery pageQuery) {
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        spaceService.checkAccess(spaceId);
        LambdaQueryWrapper<TsSpaceNews> lqw = Wrappers.<TsSpaceNews>lambdaQuery()
            .select(TsSpaceNews.class, c -> !"content".equals(c.getProperty()))
            .eq(TsSpaceNews::getSpaceId, spaceId)
            .in(bo.getPublishStatusList() != null && !bo.getPublishStatusList().isEmpty(), TsSpaceNews::getPublishStatus, bo.getPublishStatusList())
            .eq("1".equals(bo.getTopFlag()), TsSpaceNews::getTopFlag, "1")
            .and(StringUtils.isNotBlank(bo.getKeyword()), w -> w.like(TsSpaceNews::getTitle, bo.getKeyword())
                .or().like(TsSpaceNews::getSummary, bo.getKeyword()).or().like(TsSpaceNews::getSource, bo.getKeyword()))
            .orderByDesc(TsSpaceNews::getTopFlag).orderByDesc(TsSpaceNews::getPublishTime).orderByDesc(TsSpaceNews::getUpdateTime);
        Page<TsSpaceNewsVo> page = mapper.selectVoPage(pageQuery.build(), lqw);
        TsSpace space = spaceService.getEntity(spaceId);
        for (TsSpaceNewsVo vo : page.getRecords()) {
            enrich(vo, space);
        }
        return TableDataInfo.build(page);
    }

    @Override
    public TsSpaceNewsVo getById(Long newsId) {
        TsSpaceNews e = mustGet(newsId);
        spaceService.checkAccess(e.getSpaceId());
        TsSpaceNewsVo vo = MapstructUtils.convert(e, TsSpaceNewsVo.class);
        enrich(vo, spaceService.getEntity(e.getSpaceId()));
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsSpaceNewsBo bo) {
        spaceService.checkAccess(bo.getSpaceId());
        TsSpaceNews e = MapstructUtils.convert(bo, TsSpaceNews.class);
        e.setNewsId(null);
        e.setContent(sanitize(bo.getContent()));
        e.setTopFlag("0");
        e.setReadCount(0L);
        if (StringUtils.isBlank(e.getAuthor())) {
            e.setAuthor(LoginHelper.getLoginUser().getNickname());
        }
        boolean draft = Boolean.TRUE.equals(bo.getSaveAsDraft());
        e.setPublishStatus(draft ? STATUS_DRAFT : STATUS_PUBLISHED);
        e.setPublishTime(draft ? null : new Date());
        mapper.insert(e);
        return e.getNewsId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsSpaceNewsBo bo) {
        TsSpaceNews old = mustGet(bo.getNewsId());
        spaceService.checkAccess(old.getSpaceId());
        if (!old.getSpaceId().equals(bo.getSpaceId())) {
            throw new ServiceException("新闻不允许跨空间转移");
        }
        TsSpaceNews e = MapstructUtils.convert(bo, TsSpaceNews.class);
        e.setContent(sanitize(bo.getContent()));
        boolean draft = Boolean.TRUE.equals(bo.getSaveAsDraft());
        if (draft) {
            e.setPublishStatus(STATUS_DRAFT);
            e.setTopFlag("0");
        } else {
            e.setPublishStatus(STATUS_PUBLISHED);
            e.setTopFlag(old.getTopFlag());
            if (old.getPublishTime() == null) {
                e.setPublishTime(new Date());
            }
        }
        mapper.updateById(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void publish(Long newsId, boolean publish) {
        TsSpaceNews e = mustGet(newsId);
        spaceService.checkAccess(e.getSpaceId());
        String target = publish ? STATUS_PUBLISHED : STATUS_OFFLINE;
        if (target.equals(e.getPublishStatus())) {
            throw new ServiceException(publish ? "已是发布状态" : "已是下线状态");
        }
        TsSpaceNews upd = new TsSpaceNews();
        upd.setNewsId(newsId);
        upd.setPublishStatus(target);
        if (publish) {
            if (e.getPublishTime() == null) {
                upd.setPublishTime(new Date());
            }
        } else {
            upd.setTopFlag("0");
        }
        mapper.updateById(upd);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void setTop(Long newsId, boolean top) {
        TsSpaceNews e = mustGet(newsId);
        spaceService.checkAccess(e.getSpaceId());
        if (top) {
            if (!STATUS_PUBLISHED.equals(e.getPublishStatus())) {
                throw new ServiceException("仅已发布新闻可置顶");
            }
            long cnt = mapper.selectCount(Wrappers.<TsSpaceNews>lambdaQuery().eq(TsSpaceNews::getSpaceId, e.getSpaceId())
                .eq(TsSpaceNews::getTopFlag, "1").ne(TsSpaceNews::getNewsId, newsId));
            if (cnt >= MAX_TOP) {
                throw new ServiceException("置顶新闻最多 " + MAX_TOP + " 条，请先取消其它置顶");
            }
        }
        TsSpaceNews upd = new TsSpaceNews();
        upd.setNewsId(newsId);
        upd.setTopFlag(top ? "1" : "0");
        mapper.updateById(upd);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(Long newsId) {
        TsSpaceNews e = mustGet(newsId);
        spaceService.checkAccess(e.getSpaceId());
        if (STATUS_PUBLISHED.equals(e.getPublishStatus())) {
            throw new ServiceException("已发布新闻请先下线再删除");
        }
        mapper.deleteById(newsId);
    }

    // ---------------------------------------------------------------- 门户公开

    @Override
    public TableDataInfo<TsPortalNewsVo> portalPage(Long spaceId, String keyword, PageQuery pageQuery) {
        LambdaQueryWrapper<TsSpaceNews> lqw = publishedWrapper(spaceId)
            .select(TsSpaceNews.class, c -> !"content".equals(c.getProperty()))
            .and(StringUtils.isNotBlank(keyword), w -> w.like(TsSpaceNews::getTitle, keyword).or().like(TsSpaceNews::getSummary, keyword))
            .orderByDesc(TsSpaceNews::getTopFlag).orderByDesc(TsSpaceNews::getPublishTime);
        Page<TsSpaceNews> page = mapper.selectPage(pageQuery.build(), lqw);
        List<TsPortalNewsVo> rows = new ArrayList<>(page.getRecords().size());
        for (TsSpaceNews e : page.getRecords()) {
            rows.add(toPortal(e, false));
        }
        TableDataInfo<TsPortalNewsVo> out = TableDataInfo.build(rows);
        out.setTotal(page.getTotal());
        return out;
    }

    @Override
    public List<TsPortalNewsVo> portalTop(Long spaceId, Integer limit) {
        int n = limit == null || limit < 1 ? 3 : Math.min(limit, PORTAL_TOP_MAX);
        List<TsSpaceNews> list = mapper.selectList(publishedWrapper(spaceId)
            .select(TsSpaceNews.class, c -> !"content".equals(c.getProperty()))
            .orderByDesc(TsSpaceNews::getTopFlag).orderByDesc(TsSpaceNews::getPublishTime).last("limit " + n));
        List<TsPortalNewsVo> out = new ArrayList<>(list.size());
        for (TsSpaceNews e : list) {
            out.add(toPortal(e, false));
        }
        return out;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsPortalNewsVo portalGet(Long spaceId, Long newsId) {
        TsSpaceNews e = newsId == null ? null : mapper.selectOne(publishedWrapper(spaceId).eq(TsSpaceNews::getNewsId, newsId));
        if (e == null) {
            throw new ServiceException("新闻不存在或未发布");
        }
        mapper.incrRead(newsId);
        e.setReadCount((e.getReadCount() == null ? 0 : e.getReadCount()) + 1);
        sensitiveLogService.visit("NEWS", newsId, spaceId);
        return toPortal(e, true);
    }

    // ---------------------------------------------------------------- private

    private LambdaQueryWrapper<TsSpaceNews> publishedWrapper(Long spaceId) {
        return Wrappers.<TsSpaceNews>lambdaQuery().eq(TsSpaceNews::getSpaceId, spaceId).eq(TsSpaceNews::getPublishStatus, STATUS_PUBLISHED);
    }

    private TsSpaceNews mustGet(Long id) {
        TsSpaceNews e = id == null ? null : mapper.selectById(id);
        if (e == null) {
            throw new ServiceException("新闻不存在");
        }
        return e;
    }

    private void enrich(TsSpaceNewsVo vo, TsSpace space) {
        if (space != null) {
            vo.setSpaceName(space.getSpaceName());
        }
        if (vo.getCreateBy() != null) {
            vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
        }
        vo.setCoverUrl(coverUrl(vo.getCoverOssId()));
    }

    private TsPortalNewsVo toPortal(TsSpaceNews e, boolean withContent) {
        TsPortalNewsVo vo = new TsPortalNewsVo();
        vo.setNewsId(e.getNewsId());
        vo.setTitle(e.getTitle());
        vo.setSummary(e.getSummary());
        vo.setCoverUrl(coverUrl(e.getCoverOssId()));
        vo.setSource(e.getSource());
        vo.setAuthor(e.getAuthor());
        vo.setPublishTime(e.getPublishTime());
        vo.setTopFlag(e.getTopFlag());
        vo.setReadCount(e.getReadCount());
        if (withContent) {
            vo.setContent(e.getContent());
        }
        return vo;
    }

    private String coverUrl(Long ossId) {
        if (ossId == null) {
            return null;
        }
        try {
            return ossService.selectUrlByIds(String.valueOf(ossId));
        } catch (Exception ex) {
            return null;
        }
    }

    static String sanitize(String html) {
        if (StringUtils.isBlank(html)) {
            return html;
        }
        String prev;
        String cur = html;
        int guard = 0;
        do {
            prev = cur;
            cur = UNSAFE_HTML.matcher(prev).replaceAll("");
        } while (!cur.equals(prev) && ++guard < 5);
        return cur;
    }
}
