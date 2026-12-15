package org.dromara.trustspace.clue.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.DeptService;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.system.domain.vo.SysUserVo;
import org.dromara.system.service.ISysUserService;
import org.dromara.trustspace.clue.domain.TsClue;
import org.dromara.trustspace.clue.domain.TsClueFollow;
import org.dromara.trustspace.clue.domain.bo.*;
import org.dromara.trustspace.clue.domain.vo.TsClueVo;
import org.dromara.trustspace.clue.mapper.TsClueFollowMapper;
import org.dromara.trustspace.clue.mapper.TsClueMapper;
import org.dromara.trustspace.clue.service.ITsClueService;
import org.dromara.trustspace.clue.support.CrmScope;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.opportunity.domain.TsOpportunity;
import org.dromara.trustspace.opportunity.service.ITsOpportunityService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * 线索服务实现：登记 / 编辑 / 跟进 / 转商机 / 失效 / 改派；超期标色（7 天黄 / 15 天红）；数据范围与生态工作台一致
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsClueServiceImpl implements ITsClueService {

    /** 导出守卫（统一规则，台账 W5-R4-6）：超过上限不截断，直接提示缩小筛选范围 */
    private static final int EXPORT_MAX_ROWS = 5000;
    private static final String EXPORT_LIMIT_MSG = "导出结果超过 5000 行，请缩小筛选范围";

    public static final String ST_PENDING = "PENDING";
    public static final String ST_FOLLOWING = "FOLLOWING";
    public static final String ST_CONVERTED = "CONVERTED";
    public static final String ST_INVALID = "INVALID";
    private static final int WARN_DAYS = 7;
    private static final int DANGER_DAYS = 15;
    private static final int FOLLOW_LIMIT = 30;
    private static final String BIZ = TsConstants.TodoBiz.CLUE;
    private static final String ROUTE_CLUE = "/eco-admin/crm/clue";
    private static final Set<String> SOURCES = Set.of("PARTNER", "WEBSITE", "EXPO", "PHONE", "REFERRAL", "OTHER");
    private static final Set<String> FOLLOW_TYPES = Set.of("PHONE", "VISIT", "WECHAT", "EMAIL", "MEETING");
    private static final Set<String> ORDER_WHITELIST = Set.of("createTime", "lastFollowTime", "nextFollowTime", "budget", "clueLevel", "clueStatus");

    private final TsClueMapper clueMapper;
    private final TsClueFollowMapper followMapper;
    private final BizNoService bizNoService;
    private final TodoService todoService;
    private final SensitiveLogService sensitiveLogService;
    private final UserService userService;
    private final DeptService deptService;
    private final ISysUserService sysUserService;
    private final ITsOpportunityService opportunityService;
    private final JdbcTemplate jdbcTemplate;

    // ------------------------------------------------------------------ 查询

    @Override
    public TableDataInfo<TsClueVo> page(TsClueQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsClue> lqw = buildWrapper(bo);
        applyOrder(lqw, pageQuery);
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        Page<TsClueVo> page = clueMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(v -> enrich(v, false));
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsClueVo> listForExport(TsClueQueryBo bo) {
        if (clueMapper.selectCount(buildWrapper(bo)) > EXPORT_MAX_ROWS) {
            throw new ServiceException(EXPORT_LIMIT_MSG);
        }
        List<TsClueVo> list = clueMapper.selectVoList(buildWrapper(bo).orderByDesc(TsClue::getCreateTime).last("limit " + EXPORT_MAX_ROWS));
        list.forEach(v -> enrich(v, false));
        return list;
    }

    @Override
    public TsClueVo getById(Long clueId, boolean plain) {
        TsClueVo vo = clueMapper.selectVoById(clueId);
        if (vo == null) {
            throw new ServiceException("线索不存在");
        }
        if (!CrmScope.canOperate(vo.getOwnerUserId(), vo.getOwnerDeptId(), vo.getCreateBy())) {
            throw new ServiceException("无权查看该线索");
        }
        enrich(vo, plain);
        if (plain) {
            sensitiveLogService.record("VIEW_PLAIN", BIZ, clueId, "contact_phone", null, vo.getClueNo());
        }
        vo.setFollows(followMapper.selectVoList(Wrappers.<TsClueFollow>lambdaQuery().eq(TsClueFollow::getClueId, clueId)
            .orderByDesc(TsClueFollow::getFollowTime).last("limit " + FOLLOW_LIMIT)));
        if (vo.getOpportunityId() != null) {
            TsOpportunity opp = opportunityService.getEntity(vo.getOpportunityId());
            vo.setOpportunityNo(opp == null ? null : opp.getOpportunityNo());
        }
        return vo;
    }

    @Override
    public TsClue getEntity(Long clueId) {
        return clueMapper.selectById(clueId);
    }

    // ------------------------------------------------------------------ 写

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsClueBo bo) {
        validate(bo);
        TsClue e = MapstructUtils.convert(bo, TsClue.class);
        e.setClueNo(bizNoService.nextDaily(TsConstants.SeqKey.CLUE));
        e.setClueStatus(ST_PENDING);
        e.setClueLevel(StringUtils.blankToDefault(bo.getClueLevel(), "C"));
        e.setFollowCount(0);
        fillOwner(e, bo.getOwnerUserId());
        fillPartner(e, bo);
        clueMapper.insert(e);
        if (!Objects.equals(e.getOwnerUserId(), LoginHelper.getUserId())) {
            todoService.createForUser(TsConstants.EndType.ECO, null, "CLUE_FOLLOW",
                "线索「" + e.getClueName() + "」待跟进", BIZ, e.getClueId(), e.getClueNo(),
                ROUTE_CLUE, "ts:clue:follow", e.getOwnerUserId(), LoginHelper.getUserId());
        }
        return e.getClueId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsClueBo bo) {
        TsClue e = requireOperable(bo.getClueId());
        requireOpen(e);
        validate(bo);
        String no = e.getClueNo();
        String status = e.getClueStatus();
        Integer cnt = e.getFollowCount();
        Date last = e.getLastFollowTime();
        Long oldOwner = e.getOwnerUserId();
        Long oppId = e.getOpportunityId();
        MapstructUtils.convert(bo, e);
        e.setClueNo(no);
        e.setClueStatus(status);
        e.setFollowCount(cnt);
        e.setLastFollowTime(last);
        e.setOpportunityId(oppId);
        e.setClueLevel(StringUtils.blankToDefault(bo.getClueLevel(), "C"));
        if (bo.getOwnerUserId() != null && !Objects.equals(bo.getOwnerUserId(), oldOwner)) {
            if (!CrmScope.isLeaderOrAbove()) {
                throw new ServiceException("仅管理员或部门负责人可改派负责人");
            }
            fillOwner(e, bo.getOwnerUserId());
        } else {
            e.setOwnerUserId(oldOwner);
        }
        fillPartner(e, bo);
        clueMapper.updateById(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long follow(TsClueFollowBo bo) {
        TsClue e = requireOperable(bo.getClueId());
        requireOpen(e);
        if (!FOLLOW_TYPES.contains(bo.getFollowType())) {
            throw new ServiceException("跟进方式不合法");
        }
        Date now = new Date();
        TsClueFollow f = new TsClueFollow();
        f.setClueId(e.getClueId());
        f.setFollowType(bo.getFollowType());
        f.setContent(bo.getContent());
        f.setNextFollowTime(bo.getNextFollowTime());
        f.setFollowUserId(LoginHelper.getUserId());
        f.setFollowUserName(LoginHelper.getLoginUser().getNickname());
        f.setFollowTime(now);
        followMapper.insert(f);

        e.setFollowCount((e.getFollowCount() == null ? 0 : e.getFollowCount()) + 1);
        e.setLastFollowTime(now);
        e.setNextFollowTime(bo.getNextFollowTime());
        if (StringUtils.isNotBlank(bo.getClueLevel())) {
            if (!bo.getClueLevel().matches("^[ABC]$")) {
                throw new ServiceException("线索等级须为 A / B / C");
            }
            e.setClueLevel(bo.getClueLevel());
        }
        if (ST_PENDING.equals(e.getClueStatus())) {
            e.setClueStatus(ST_FOLLOWING);
        }
        clueMapper.updateById(e);
        return f.getFollowId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long toOpportunity(TsClueConvertBo bo) {
        TsClue e = requireOperable(bo.getClueId());
        requireOpen(e);
        TsOpportunity opp = opportunityService.createFromClue(e, bo);
        e.setClueStatus(ST_CONVERTED);
        e.setOpportunityId(opp.getOpportunityId());
        clueMapper.updateById(e);
        todoService.done(BIZ, e.getClueId());
        return opp.getOpportunityId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void invalid(TsClueInvalidBo bo) {
        TsClue e = requireOperable(bo.getClueId());
        requireOpen(e);
        e.setClueStatus(ST_INVALID);
        e.setInvalidReason(bo.getInvalidReason());
        clueMapper.updateById(e);
        todoService.cancel(BIZ, e.getClueId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void reassign(Long clueId, Long ownerUserId) {
        if (!CrmScope.isLeaderOrAbove()) {
            throw new ServiceException("仅管理员或部门负责人可改派负责人");
        }
        TsClue e = requireOperable(clueId);
        requireOpen(e);
        if (ownerUserId == null) {
            throw new ServiceException("新负责人不能为空");
        }
        if (Objects.equals(ownerUserId, e.getOwnerUserId())) {
            throw new ServiceException("新负责人与当前负责人相同");
        }
        fillOwner(e, ownerUserId);
        clueMapper.updateById(e);
        todoService.cancel(BIZ, clueId);
        todoService.createForUser(TsConstants.EndType.ECO, null, "CLUE_FOLLOW",
            "线索「" + e.getClueName() + "」已改派给您，请跟进", BIZ, e.getClueId(), e.getClueNo(),
            ROUTE_CLUE, "ts:clue:follow", ownerUserId, LoginHelper.getUserId());
    }

    @Override
    public List<java.util.Map<String, Object>> partnerOptions(String keyword) {
        String kw = StringUtils.isBlank(keyword) ? null : "%" + StringUtils.substring(keyword.trim(), 0, 30) + "%";
        return jdbcTemplate.query(
            "select partner_id, partner_name, industry_codes from ts_partner where del_flag = '0' and coop_status = 'ACTIVE'"
                + (kw == null ? "" : " and (partner_name like ? or display_name like ?)") + " order by partner_id limit 20",
            kw == null ? new Object[0] : new Object[]{kw, kw},
            (rs, i) -> {
                java.util.Map<String, Object> m = new java.util.LinkedHashMap<>();
                m.put("partnerId", rs.getLong("partner_id"));
                m.put("partnerName", rs.getString("partner_name"));
                m.put("industryCodes", rs.getString("industry_codes"));
                return m;
            });
    }

    // ------------------------------------------------------------------ private

    private LambdaQueryWrapper<TsClue> buildWrapper(TsClueQueryBo bo) {
        LambdaQueryWrapper<TsClue> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsClue::getClueName, kw).or().like(TsClue::getCustomerName, kw)
                .or().likeRight(TsClue::getClueNo, kw).or().like(TsClue::getContactName, kw));
        }
        lqw.in(bo.getIndustryCodes() != null && !bo.getIndustryCodes().isEmpty(), TsClue::getIndustryCode, bo.getIndustryCodes());
        lqw.in(bo.getStatusList() != null && !bo.getStatusList().isEmpty(), TsClue::getClueStatus, bo.getStatusList());
        // F-16：默认排除已转化线索；仅 includeConverted=true 或 statusList 显式含 CONVERTED 时返回
        boolean explicitConverted = bo.getStatusList() != null && bo.getStatusList().contains(ST_CONVERTED);
        if (!Boolean.TRUE.equals(bo.getIncludeConverted()) && !explicitConverted) {
            lqw.ne(TsClue::getClueStatus, ST_CONVERTED);
        }
        lqw.in(bo.getSourceList() != null && !bo.getSourceList().isEmpty(), TsClue::getClueSource, bo.getSourceList());
        lqw.in(bo.getLevelList() != null && !bo.getLevelList().isEmpty(), TsClue::getClueLevel, bo.getLevelList());
        lqw.eq(bo.getOwnerUserId() != null, TsClue::getOwnerUserId, bo.getOwnerUserId());
        lqw.ge(bo.getCreateTimeFrom() != null, TsClue::getCreateTime, bo.getCreateTimeFrom());
        lqw.le(bo.getCreateTimeTo() != null, TsClue::getCreateTime, bo.getCreateTimeTo());
        if ("MINE".equals(bo.getQuick())) {
            lqw.eq(TsClue::getOwnerUserId, LoginHelper.getUserId());
        } else if ("DEPT".equals(bo.getQuick()) && LoginHelper.getDeptId() != null) {
            lqw.eq(TsClue::getOwnerDeptId, LoginHelper.getDeptId());
        } else if ("OVERDUE".equals(bo.getQuick())) {
            Date line = new Date(System.currentTimeMillis() - WARN_DAYS * 86400000L);
            lqw.in(TsClue::getClueStatus, ST_PENDING, ST_FOLLOWING)
                .and(w -> w.lt(TsClue::getLastFollowTime, line).or(w2 -> w2.isNull(TsClue::getLastFollowTime).lt(TsClue::getCreateTime, line)));
        }
        applyScope(lqw);
        return lqw;
    }

    private void applyScope(LambdaQueryWrapper<TsClue> lqw) {
        CrmScope.Level lv = CrmScope.level();
        if (lv == CrmScope.Level.ALL) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        Long deptId = LoginHelper.getDeptId();
        lqw.and(w -> {
            w.eq(TsClue::getOwnerUserId, uid).or().eq(TsClue::getCreateBy, uid);
            if (lv == CrmScope.Level.DEPT && deptId != null) {
                w.or().eq(TsClue::getOwnerDeptId, deptId);
            }
        });
    }

    private void applyOrder(LambdaQueryWrapper<TsClue> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.contains(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "lastFollowTime" -> lqw.orderBy(true, asc, TsClue::getLastFollowTime);
                case "nextFollowTime" -> lqw.orderBy(true, asc, TsClue::getNextFollowTime);
                case "budget" -> lqw.orderBy(true, asc, TsClue::getBudget);
                case "clueLevel" -> lqw.orderBy(true, asc, TsClue::getClueLevel);
                case "clueStatus" -> lqw.orderBy(true, asc, TsClue::getClueStatus);
                default -> lqw.orderBy(true, asc, TsClue::getCreateTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            // 非白名单列一律忽略（清空后 PageQuery 不再参与排序，避免 SqlUtil 校验抛 500）
            pageQuery.setOrderByColumn(null);
            lqw.orderByDesc(TsClue::getCreateTime);
        }
    }

    private void enrich(TsClueVo vo, boolean plain) {
        vo.setIndustryName(IndustryEnum.labelOf(vo.getIndustryCode()));
        if (!plain) {
            vo.setContactPhone(MaskUtils.phone(vo.getContactPhone()));
        }
        if (vo.getOwnerDeptId() != null) {
            vo.setOwnerDeptName(deptService.selectDeptNameByIds(String.valueOf(vo.getOwnerDeptId())));
        }
        if (vo.getCreateBy() != null) {
            vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
        }
        boolean open = ST_PENDING.equals(vo.getClueStatus()) || ST_FOLLOWING.equals(vo.getClueStatus());
        Date base = vo.getLastFollowTime() != null ? vo.getLastFollowTime() : vo.getCreateTime();
        int idle = base == null ? 0 : (int) ((System.currentTimeMillis() - base.getTime()) / 86400000L);
        vo.setIdleDays(idle);
        vo.setOverdueLevel(!open ? "NONE" : idle >= DANGER_DAYS ? "DANGER" : idle >= WARN_DAYS ? "WARN" : "NONE");
        vo.setCanEdit(open && CrmScope.canOperate(vo.getOwnerUserId(), vo.getOwnerDeptId(), vo.getCreateBy()));
    }

    private void validate(TsClueBo bo) {
        if (!IndustryEnum.isValid(bo.getIndustryCode())) {
            throw new ServiceException("所属行业不合法");
        }
        if (!SOURCES.contains(bo.getClueSource())) {
            throw new ServiceException("线索来源不合法");
        }
        if ("PARTNER".equals(bo.getClueSource()) && bo.getReferrerPartnerId() == null) {
            throw new ServiceException("来源为伙伴推荐时须选择推荐伙伴");
        }
    }

    private void fillOwner(TsClue e, Long ownerUserId) {
        Long uid = ownerUserId != null ? ownerUserId : LoginHelper.getUserId();
        SysUserVo u = sysUserService.selectUserById(uid);
        if (u == null) {
            throw new ServiceException("负责人不存在");
        }
        e.setOwnerUserId(u.getUserId());
        e.setOwnerName(u.getNickName());
        e.setOwnerDeptId(u.getDeptId());
    }

    /** 推荐伙伴名称快照（ts_partner 由 W3 维护，此处只读名称） */
    private void fillPartner(TsClue e, TsClueBo bo) {
        if (!"PARTNER".equals(bo.getClueSource())) {
            e.setReferrerPartnerId(null);
            e.setReferrerPartnerName(null);
            return;
        }
        List<String> names = jdbcTemplate.queryForList(
            "select partner_name from ts_partner where partner_id = ? and del_flag = '0' and coop_status = 'ACTIVE'", String.class, bo.getReferrerPartnerId());
        if (names.isEmpty()) {
            throw new ServiceException("推荐伙伴不存在或已停用");
        }
        e.setReferrerPartnerId(bo.getReferrerPartnerId());
        e.setReferrerPartnerName(names.get(0));
    }

    private TsClue requireOperable(Long clueId) {
        TsClue e = clueMapper.selectById(clueId);
        if (e == null) {
            throw new ServiceException("线索不存在");
        }
        if (!CrmScope.canOperate(e.getOwnerUserId(), e.getOwnerDeptId(), e.getCreateBy())) {
            throw new ServiceException("仅负责人或本部门负责人可操作该线索");
        }
        return e;
    }

    private static void requireOpen(TsClue e) {
        if (ST_CONVERTED.equals(e.getClueStatus())) {
            throw new ServiceException("线索已转为商机，不可再变更");
        }
        if (ST_INVALID.equals(e.getClueStatus())) {
            throw new ServiceException("线索已失效，不可再变更");
        }
    }
}
