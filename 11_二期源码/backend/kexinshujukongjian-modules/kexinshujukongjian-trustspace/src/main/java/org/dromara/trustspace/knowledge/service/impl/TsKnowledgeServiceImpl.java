package org.dromara.trustspace.knowledge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.AttachmentService;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.knowledge.domain.TsKnowledge;
import org.dromara.trustspace.knowledge.domain.bo.TsKnowledgeBo;
import org.dromara.trustspace.knowledge.domain.bo.TsKnowledgeQueryBo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgePublicVo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgeTreeVo;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgeVo;
import org.dromara.trustspace.knowledge.mapper.TsKnowledgeMapper;
import org.dromara.trustspace.knowledge.service.ITsKnowledgeService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Pattern;

/**
 * 知识体系支撑实现
 * <p>
 * 规则：9 栏目固定（与字典 ts_knowledge_column 一致）；全局置顶 ≤3（超出抛错）；阅读量 = read_count +1 且写 ts_visit_log(KNOWLEDGE)；
 * 富文本过滤 script / iframe / on* 事件；附件走 AttachmentService(KNOWLEDGE, "file")；编辑 / 删除 仅发布人或管理员。
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsKnowledgeServiceImpl implements ITsKnowledgeService {

    private static final String ATTACH_FIELD = "file";
    private static final String STATUS_DRAFT = "DRAFT";
    private static final String STATUS_PUBLISHED = "PUBLISHED";
    private static final Set<String> ADMIN_ROLES = Set.of("superadmin", "ts_admin", "ts_operator", "ts_dept_leader");
    /** 9 栏目固定顺序 */
    private static final LinkedHashMap<String, String> COLUMNS = new LinkedHashMap<>();
    private static final Pattern UNSAFE_HTML = Pattern.compile("(?is)<\\s*(script|iframe|object|embed|link|meta|style)[^>]*>.*?<\\s*/\\s*\\1\\s*>|<\\s*(script|iframe|object|embed|link|meta)[^>]*/?>|\\son\\w+\\s*=\\s*(\"[^\"]*\"|'[^']*'|[^\\s>]+)|javascript:");

    static {
        COLUMNS.put("INDUSTRY", "行业知识");
        COLUMNS.put("CASE", "行业案例");
        COLUMNS.put("WIKI", "公司百科");
        COLUMNS.put("GUIDE", "业务指导");
        COLUMNS.put("SUPPORT", "资源支撑");
        COLUMNS.put("NEWS", "行业动态");
        COLUMNS.put("TRAINING", "专题培训");
        COLUMNS.put("POLICY", "政策法规");
        COLUMNS.put("MARKETING", "营销素材");
    }

    private final TsKnowledgeMapper mapper;
    private final AttachmentService attachmentService;
    private final SensitiveLogService sensitiveLogService;
    private final UserService userService;

    @Override
    public TableDataInfo<TsKnowledgeVo> page(TsKnowledgeQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsKnowledge> lqw = Wrappers.lambdaQuery();
        // 列表不取正文
        lqw.select(TsKnowledge.class, c -> !"content".equals(c.getProperty()));
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsKnowledge::getTitle, kw).or().like(TsKnowledge::getSummary, kw).or().like(TsKnowledge::getTags, kw).or().like(TsKnowledge::getSource, kw));
        }
        lqw.eq(StringUtils.isNotBlank(bo.getColumnCode()), TsKnowledge::getColumnCode, bo.getColumnCode());
        lqw.in(bo.getPublishStatusList() != null && !bo.getPublishStatusList().isEmpty(), TsKnowledge::getPublishStatus, bo.getPublishStatusList());
        lqw.eq(StringUtils.isNotBlank(bo.getTopFlag()), TsKnowledge::getTopFlag, bo.getTopFlag());
        Long uid = LoginHelper.getUserId();
        if (Boolean.TRUE.equals(bo.getMineOnly())) {
            lqw.eq(TsKnowledge::getCreateBy, uid);
        } else if (!isAdmin()) {
            // 他人草稿不可见
            lqw.and(w -> w.eq(TsKnowledge::getPublishStatus, STATUS_PUBLISHED).or().eq(TsKnowledge::getCreateBy, uid));
        }
        String col = pageQuery.getOrderByColumn();
        boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
        if ("readCount".equals(col)) {
            lqw.orderByDesc(TsKnowledge::getTopFlag).orderBy(true, asc, TsKnowledge::getReadCount);
            pageQuery.setOrderByColumn(null);
        } else if ("effectiveDate".equals(col)) {
            lqw.orderByDesc(TsKnowledge::getTopFlag).orderBy(true, asc, TsKnowledge::getEffectiveDate);
            pageQuery.setOrderByColumn(null);
        } else if ("createTime".equals(col)) {
            lqw.orderByDesc(TsKnowledge::getTopFlag).orderBy(true, asc, TsKnowledge::getCreateTime);
            pageQuery.setOrderByColumn(null);
        } else {
            lqw.orderByDesc(TsKnowledge::getTopFlag).orderByDesc(TsKnowledge::getUpdateTime);
            pageQuery.setOrderByColumn(null);
        }
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        Page<TsKnowledgeVo> page = mapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(this::enrich);
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsKnowledgeTreeVo> tree() {
        Map<String, long[]> cnt = new HashMap<>();
        for (Map<String, Object> row : mapper.countByColumn()) {
            String code = String.valueOf(row.get("column_code"));
            long[] c = cnt.computeIfAbsent(code, k -> new long[3]);
            long n = ((Number) row.get("cnt")).longValue();
            if (STATUS_PUBLISHED.equals(row.get("publish_status"))) {
                c[0] += n;
            } else {
                c[1] += n;
            }
            if ("1".equals(String.valueOf(row.get("top_flag")))) {
                c[2] += n;
            }
        }
        List<TsKnowledgeTreeVo> list = new ArrayList<>();
        int i = 0;
        for (Map.Entry<String, String> e : COLUMNS.entrySet()) {
            long[] c = cnt.getOrDefault(e.getKey(), new long[3]);
            list.add(new TsKnowledgeTreeVo(e.getKey(), e.getValue(), ++i, c[0], c[1], c[2]));
        }
        return list;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsKnowledgeVo getById(Long knowledgeId, boolean countRead) {
        TsKnowledgeVo vo = mapper.selectVoById(knowledgeId);
        if (vo == null) {
            throw new ServiceException("知识不存在");
        }
        if (STATUS_DRAFT.equals(vo.getPublishStatus()) && !isAdmin() && !Objects.equals(vo.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("草稿仅发布人可见");
        }
        enrich(vo);
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.KNOWLEDGE, knowledgeId, ATTACH_FIELD));
        if (countRead && STATUS_PUBLISHED.equals(vo.getPublishStatus())) {
            mapper.update(null, Wrappers.<TsKnowledge>lambdaUpdate().eq(TsKnowledge::getKnowledgeId, knowledgeId).setSql("read_count = read_count + 1"));
            sensitiveLogService.visit("KNOWLEDGE", knowledgeId, null);
            vo.setReadCount((vo.getReadCount() == null ? 0 : vo.getReadCount()) + 1);
        }
        return vo;
    }

    @Override
    public List<TsKnowledgeVo> listTop() {
        List<TsKnowledgeVo> list = mapper.selectVoList(Wrappers.<TsKnowledge>lambdaQuery()
            .select(TsKnowledge.class, c -> !"content".equals(c.getProperty()))
            .eq(TsKnowledge::getTopFlag, "1").eq(TsKnowledge::getPublishStatus, STATUS_PUBLISHED)
            .orderByDesc(TsKnowledge::getUpdateTime).last("limit " + MAX_TOP));
        list.forEach(this::enrich);
        return list;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsKnowledgeBo bo) {
        validate(bo);
        TsKnowledge e = MapstructUtils.convert(bo, TsKnowledge.class);
        e.setKnowledgeId(null);
        e.setContent(sanitize(bo.getContent()));
        e.setTopFlag("0");
        e.setReadCount(0L);
        e.setAttachmentCount(bo.getAttachmentOssIds() == null ? 0 : bo.getAttachmentOssIds().size());
        e.setPublishStatus(Boolean.TRUE.equals(bo.getSaveAsDraft()) ? STATUS_DRAFT : STATUS_PUBLISHED);
        mapper.insert(e);
        if (bo.getAttachmentOssIds() != null) {
            attachmentService.replace(TsConstants.AttachBiz.KNOWLEDGE, e.getKnowledgeId(), ATTACH_FIELD, bo.getAttachmentOssIds());
        }
        return e.getKnowledgeId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsKnowledgeBo bo) {
        validate(bo);
        TsKnowledge e = mustGet(bo.getKnowledgeId());
        checkOwner(e);
        String keepTop = e.getTopFlag();
        Long keepRead = e.getReadCount();
        String keepStatus = e.getPublishStatus();
        MapstructUtils.convert(bo, e);
        e.setContent(sanitize(bo.getContent()));
        e.setTopFlag(keepTop);
        e.setReadCount(keepRead);
        // 草稿「保存并发布」
        boolean promote = STATUS_DRAFT.equals(keepStatus) && !Boolean.TRUE.equals(bo.getSaveAsDraft());
        e.setPublishStatus(promote ? STATUS_PUBLISHED : keepStatus);
        if (bo.getAttachmentOssIds() != null) {
            attachmentService.replace(TsConstants.AttachBiz.KNOWLEDGE, e.getKnowledgeId(), ATTACH_FIELD, bo.getAttachmentOssIds());
            e.setAttachmentCount(bo.getAttachmentOssIds().size());
        }
        mapper.updateById(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void publish(Long knowledgeId, boolean publish) {
        TsKnowledge e = mustGet(knowledgeId);
        checkOwner(e);
        String target = publish ? STATUS_PUBLISHED : STATUS_DRAFT;
        if (target.equals(e.getPublishStatus())) {
            throw new ServiceException(publish ? "已是发布状态" : "已是草稿状态");
        }
        e.setPublishStatus(target);
        if (!publish) {
            e.setTopFlag("0");
        }
        mapper.updateById(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void top(Long knowledgeId, boolean top) {
        TsKnowledge e = mustGet(knowledgeId);
        if (top) {
            if (!STATUS_PUBLISHED.equals(e.getPublishStatus())) {
                throw new ServiceException("仅已发布的知识可置顶");
            }
            if ("1".equals(e.getTopFlag())) {
                throw new ServiceException("该知识已置顶");
            }
            long n = mapper.selectCount(Wrappers.<TsKnowledge>lambdaQuery().eq(TsKnowledge::getTopFlag, "1"));
            if (n >= MAX_TOP) {
                throw new ServiceException("置顶数量已达上限 " + MAX_TOP + " 条，请先取消其他置顶");
            }
        } else if (!"1".equals(e.getTopFlag())) {
            throw new ServiceException("该知识未置顶");
        }
        e.setTopFlag(top ? "1" : "0");
        mapper.updateById(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(Long knowledgeId) {
        TsKnowledge e = mustGet(knowledgeId);
        checkOwner(e);
        mapper.deleteById(knowledgeId);
        attachmentService.removeByBiz(TsConstants.AttachBiz.KNOWLEDGE, knowledgeId);
    }

    // ------------------------------------------------------------------ 门户匿名只读

    /** 门户公开列表上限（契约：limit ≤20） */
    public static final int PUBLIC_MAX_LIMIT = 20;

    @Override
    public List<TsKnowledgePublicVo> publicList(Long spaceId, String category, Integer limit) {
        int n = limit == null || limit < 1 ? 10 : Math.min(limit, PUBLIC_MAX_LIMIT);
        if (StringUtils.isNotBlank(category) && !COLUMNS.containsKey(category)) {
            throw new ServiceException("知识栏目不合法");
        }
        // ts_knowledge 为全局表（无 space_id 列，列语义冻结）；spaceId 仅用于访问留痕与未来按空间过滤的契约占位
        List<TsKnowledge> list = mapper.selectList(Wrappers.<TsKnowledge>lambdaQuery()
            .select(TsKnowledge.class, c -> !"content".equals(c.getProperty()))
            .eq(TsKnowledge::getPublishStatus, STATUS_PUBLISHED)
            .eq(StringUtils.isNotBlank(category), TsKnowledge::getColumnCode, category)
            .orderByDesc(TsKnowledge::getTopFlag).orderByDesc(TsKnowledge::getEffectiveDate).orderByDesc(TsKnowledge::getUpdateTime)
            .last("limit " + n));
        List<TsKnowledgePublicVo> out = new ArrayList<>(list.size());
        for (TsKnowledge e : list) {
            out.add(toPublic(e, false));
        }
        return out;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsKnowledgePublicVo publicGet(Long knowledgeId, Long spaceId) {
        TsKnowledge e = knowledgeId == null ? null : mapper.selectById(knowledgeId);
        if (e == null || !STATUS_PUBLISHED.equals(e.getPublishStatus())) {
            throw new ServiceException("知识不存在或未发布");
        }
        mapper.update(null, Wrappers.<TsKnowledge>lambdaUpdate().eq(TsKnowledge::getKnowledgeId, knowledgeId).setSql("read_count = read_count + 1"));
        sensitiveLogService.visit("KNOWLEDGE", knowledgeId, spaceId);
        e.setReadCount((e.getReadCount() == null ? 0 : e.getReadCount()) + 1);
        TsKnowledgePublicVo vo = toPublic(e, true);
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.KNOWLEDGE, knowledgeId, ATTACH_FIELD));
        return vo;
    }

    private TsKnowledgePublicVo toPublic(TsKnowledge e, boolean withContent) {
        TsKnowledgePublicVo vo = new TsKnowledgePublicVo();
        vo.setId(e.getKnowledgeId());
        vo.setCategory(e.getColumnCode());
        vo.setCategoryName(COLUMNS.getOrDefault(e.getColumnCode(), e.getColumnCode()));
        vo.setTitle(e.getTitle());
        vo.setSummary(e.getSummary());
        vo.setSource(e.getSource());
        vo.setEffectiveDate(e.getEffectiveDate());
        vo.setTags(e.getTags());
        vo.setTopFlag(e.getTopFlag());
        vo.setReadCount(e.getReadCount());
        vo.setPublishTime(e.getUpdateTime() != null ? e.getUpdateTime() : e.getCreateTime());
        if (withContent) {
            vo.setContent(e.getContent());
        }
        return vo;
    }

    // ------------------------------------------------------------------ private

    private void validate(TsKnowledgeBo bo) {
        if (!COLUMNS.containsKey(bo.getColumnCode())) {
            throw new ServiceException("知识栏目不合法");
        }
        String plain = bo.getContent() == null ? "" : bo.getContent().replaceAll("<[^>]+>", "").trim();
        if (plain.isEmpty() && !bo.getContent().contains("<img")) {
            throw new ServiceException("正文不能为空");
        }
    }

    /** 过滤脚本 / 事件属性，保留常规富文本标签 */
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

    private TsKnowledge mustGet(Long id) {
        TsKnowledge e = id == null ? null : mapper.selectById(id);
        if (e == null) {
            throw new ServiceException("知识不存在");
        }
        return e;
    }

    private void checkOwner(TsKnowledge e) {
        if (!isAdmin() && !Objects.equals(e.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("仅发布人或管理员可操作");
        }
    }

    private boolean isAdmin() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(ADMIN_ROLES::contains);
    }

    private void enrich(TsKnowledgeVo vo) {
        vo.setColumnName(COLUMNS.getOrDefault(vo.getColumnCode(), vo.getColumnCode()));
        if (vo.getCreateBy() != null) {
            vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
        }
        vo.setCanEdit(isAdmin() || Objects.equals(vo.getCreateBy(), LoginHelper.getUserId()));
    }
}
