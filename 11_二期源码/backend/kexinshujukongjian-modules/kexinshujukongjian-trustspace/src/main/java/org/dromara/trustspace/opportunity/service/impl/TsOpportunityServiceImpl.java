package org.dromara.trustspace.opportunity.service.impl;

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
import org.dromara.trustspace.clue.domain.bo.TsClueConvertBo;
import org.dromara.trustspace.clue.support.CrmScope;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.opportunity.domain.TsOpportunity;
import org.dromara.trustspace.opportunity.domain.TsOpportunityMember;
import org.dromara.trustspace.opportunity.domain.TsOpportunityStageLog;
import org.dromara.trustspace.opportunity.domain.bo.*;
import org.dromara.trustspace.opportunity.domain.vo.TsOpportunityVo;
import org.dromara.trustspace.opportunity.mapper.TsOpportunityMapper;
import org.dromara.trustspace.opportunity.mapper.TsOpportunityMemberMapper;
import org.dromara.trustspace.opportunity.mapper.TsOpportunityStageLogMapper;
import org.dromara.trustspace.opportunity.service.ITsOpportunityService;
import org.dromara.trustspace.opportunity.support.OppStage;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.dromara.trustspace.project.domain.TsProject;
import org.dromara.trustspace.project.service.ITsProjectService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 商机服务实现：列表 / 看板 / 阶段推进（写阶段日志）/ 协同人 / 关联订单 / 赢单（回填 sign_* + 自动建项目）/ 输单
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsOpportunityServiceImpl implements ITsOpportunityService {

    /** 导出守卫（统一规则，台账 W5-R4-6）：超过上限不截断，直接提示缩小筛选范围 */
    private static final int EXPORT_MAX_ROWS = 5000;
    private static final String EXPORT_LIMIT_MSG = "导出结果超过 5000 行，请缩小筛选范围";

    private static final String ROLE_OWNER = "OWNER";
    private static final String ROLE_ASSIST = "ASSIST";
    private static final int MAX_MEMBERS = 5;
    private static final int BOARD_LIMIT_PER_STAGE = 100;
    private static final String ROUTE_OPP = "/eco-admin/crm/opportunity";
    private static final Set<String> LOSE_REASONS = Set.of("PRICE", "MISMATCH", "BUDGET_CANCEL", "COMPETITOR", "OTHER");
    private static final Set<String> ORDER_WHITELIST = Set.of("expectedAmount", "weightedAmount", "expectedSignDate", "stage", "createTime", "lastPushTime");

    private final TsOpportunityMapper oppMapper;
    private final TsOpportunityMemberMapper memberMapper;
    private final TsOpportunityStageLogMapper stageLogMapper;
    private final BizNoService bizNoService;
    private final TodoService todoService;
    private final UserService userService;
    private final DeptService deptService;
    private final ISysUserService sysUserService;
    private final Phase1OrderGateway orderGateway;
    private final ITsProjectService projectService;

    // ------------------------------------------------------------------ 查询

    @Override
    public TableDataInfo<TsOpportunityVo> page(TsOpportunityQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsOpportunity> lqw = buildWrapper(bo);
        applyOrder(lqw, pageQuery);
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        Page<TsOpportunityVo> page = oppMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(this::enrich);
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsOpportunityVo> board(TsOpportunityQueryBo bo) {
        List<TsOpportunityVo> out = new ArrayList<>();
        for (OppStage s : OppStage.values()) {
            LambdaQueryWrapper<TsOpportunity> lqw = buildWrapper(bo).eq(TsOpportunity::getStage, s.getCode())
                .orderByDesc(TsOpportunity::getLastPushTime).orderByDesc(TsOpportunity::getCreateTime)
                .last("limit " + BOARD_LIMIT_PER_STAGE);
            List<TsOpportunityVo> list = oppMapper.selectVoList(lqw);
            list.forEach(this::enrich);
            out.addAll(list);
        }
        return out;
    }

    @Override
    public List<TsOpportunityVo> listForExport(TsOpportunityQueryBo bo) {
        if (oppMapper.selectCount(buildWrapper(bo)) > EXPORT_MAX_ROWS) {
            throw new ServiceException(EXPORT_LIMIT_MSG);
        }
        List<TsOpportunityVo> list = oppMapper.selectVoList(buildWrapper(bo).orderByDesc(TsOpportunity::getCreateTime)
            .last("limit " + EXPORT_MAX_ROWS));
        list.forEach(this::enrich);
        return list;
    }

    @Override
    public TsOpportunityVo getById(Long opportunityId) {
        TsOpportunityVo vo = oppMapper.selectVoById(opportunityId);
        if (vo == null) {
            throw new ServiceException("商机不存在");
        }
        checkVisible(vo.getOwnerUserId(), vo.getOwnerDeptId(), vo.getCreateBy(), opportunityId);
        enrich(vo);
        vo.setMembers(memberMapper.selectVoList(Wrappers.<TsOpportunityMember>lambdaQuery()
            .eq(TsOpportunityMember::getOpportunityId, opportunityId).orderByAsc(TsOpportunityMember::getId)));
        vo.setStageLogs(stageLogMapper.selectVoList(Wrappers.<TsOpportunityStageLog>lambdaQuery()
            .eq(TsOpportunityStageLog::getOpportunityId, opportunityId).orderByDesc(TsOpportunityStageLog::getOperateTime)
            .last("limit 50")));
        TsProject p = projectService.getByOpportunityId(opportunityId);
        if (p != null) {
            vo.setProjectId(p.getProjectId());
            vo.setProjectNo(p.getProjectNo());
        }
        return vo;
    }

    @Override
    public TsOpportunity getEntity(Long opportunityId) {
        return oppMapper.selectById(opportunityId);
    }

    @Override
    public List<P1OrderDTO> searchOrders(String keyword) {
        P1PageQuery q = new P1PageQuery();
        q.setPageNum(1);
        q.setPageSize(20);
        q.setKeyword(StringUtils.isBlank(keyword) ? null : StringUtils.substring(keyword.trim(), 0, 40));
        return orderGateway.page(q).getRows();
    }

    // ------------------------------------------------------------------ 新建 / 编辑

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsOpportunityBo bo) {
        validateCommon(bo);
        TsOpportunity e = MapstructUtils.convert(bo, TsOpportunity.class);
        e.setOpportunityNo(bizNoService.nextDaily(TsConstants.SeqKey.OPPORTUNITY));
        e.setStage(OppStage.CONTACT.getCode());
        e.setWinRate(bo.getWinRate() != null ? bo.getWinRate() : OppStage.CONTACT.getDefaultWinRate());
        e.setWeightedAmount(weighted(e.getExpectedAmount(), e.getWinRate()));
        e.setProductIds(joinIds(bo.getProductIdList()));
        fillOwner(e, bo.getOwnerUserId());
        e.setLastPushTime(new Date());
        oppMapper.insert(e);
        replaceMembers(e, bo.getMemberUserIds());
        log(e, null, e.getStage(), null, e.getExpectedAmount(), "新建商机");
        return e.getOpportunityId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsOpportunityBo bo) {
        TsOpportunity e = requireOperable(bo.getOpportunityId());
        requireOpen(e);
        validateCommon(bo);
        BigDecimal before = e.getExpectedAmount();
        String no = e.getOpportunityNo();
        String stage = e.getStage();
        Long oldOwner = e.getOwnerUserId();
        MapstructUtils.convert(bo, e);
        e.setOpportunityNo(no);
        e.setStage(stage);
        e.setWinRate(bo.getWinRate() != null ? bo.getWinRate() : e.getWinRate());
        e.setWeightedAmount(weighted(e.getExpectedAmount(), e.getWinRate()));
        e.setProductIds(joinIds(bo.getProductIdList()));
        if (bo.getOwnerUserId() != null && !Objects.equals(bo.getOwnerUserId(), oldOwner)) {
            if (!CrmScope.isLeaderOrAbove()) {
                throw new ServiceException("仅管理员或部门负责人可变更负责人");
            }
            fillOwner(e, bo.getOwnerUserId());
        } else {
            e.setOwnerUserId(oldOwner);
        }
        oppMapper.updateById(e);
        if (bo.getMemberUserIds() != null) {
            replaceMembers(e, bo.getMemberUserIds());
        } else {
            syncOwnerMember(e);
        }
        if (before != null && e.getExpectedAmount() != null && before.compareTo(e.getExpectedAmount()) != 0) {
            log(e, e.getStage(), e.getStage(), before, e.getExpectedAmount(), "调整预计金额");
        }
    }

    // ------------------------------------------------------------------ 流转

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeStage(TsOpportunityStageBo bo) {
        TsOpportunity e = requireOperable(bo.getOpportunityId());
        requireOpen(e);
        OppStage to = OppStage.of(bo.getToStage());
        if (to == null) {
            throw new ServiceException("目标阶段不合法");
        }
        if (to.isFinal()) {
            throw new ServiceException("赢单 / 输单请使用对应操作");
        }
        if (to.getCode().equals(e.getStage()) && bo.getExpectedAmount() == null && bo.getWinRate() == null) {
            throw new ServiceException("目标阶段与当前阶段相同");
        }
        String from = e.getStage();
        BigDecimal before = e.getExpectedAmount();
        e.setStage(to.getCode());
        e.setWinRate(bo.getWinRate() != null ? bo.getWinRate() : to.getDefaultWinRate());
        if (bo.getExpectedAmount() != null) {
            e.setExpectedAmount(bo.getExpectedAmount());
        }
        e.setWeightedAmount(weighted(e.getExpectedAmount(), e.getWinRate()));
        e.setLastPushTime(new Date());
        oppMapper.updateById(e);
        log(e, from, to.getCode(), before, e.getExpectedAmount(), bo.getDescription());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void follow(TsOpportunityFollowBo bo) {
        TsOpportunity e = requireOperable(bo.getOpportunityId());
        requireOpen(e);
        e.setLastPushTime(new Date());
        oppMapper.updateById(e);
        log(e, e.getStage(), e.getStage(), e.getExpectedAmount(), e.getExpectedAmount(), bo.getContent());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void setMembers(TsOpportunityMemberBo bo) {
        TsOpportunity e = requireOperable(bo.getOpportunityId());
        requireOpen(e);
        replaceMembers(e, bo.getMemberUserIds());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void linkOrder(TsOpportunityLinkOrderBo bo) {
        TsOpportunity e = requireOperable(bo.getOpportunityId());
        if (OppStage.LOST.getCode().equals(e.getStage())) {
            throw new ServiceException("已输单的商机不能关联订单");
        }
        P1OrderDTO order = requireOrder(bo.getOrderNo(), e.getOpportunityId());
        e.setOrderNo(order.getOrderNo());
        e.setOrderId(order.getOrderId());
        oppMapper.updateById(e);
        log(e, e.getStage(), e.getStage(), e.getExpectedAmount(), e.getExpectedAmount(),
            "关联一期订单 " + order.getOrderNo() + "（" + order.getAmount() + " 元）");
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long win(TsOpportunityWinBo bo) {
        TsOpportunity e = requireOperable(bo.getOpportunityId());
        requireOpen(e);
        P1OrderDTO order = requireOrder(bo.getOrderNo(), e.getOpportunityId());
        String from = e.getStage();
        BigDecimal before = e.getExpectedAmount();
        Date signDate = bo.getSignDate() != null ? bo.getSignDate() : new Date();
        BigDecimal signAmount = bo.getSignAmount() != null ? bo.getSignAmount() : order.getAmount();
        if (signAmount == null || signAmount.signum() <= 0) {
            throw new ServiceException("签约金额须大于 0");
        }
        if (bo.getPlanStartDate() != null && bo.getPlanEndDate() != null && bo.getPlanEndDate().before(bo.getPlanStartDate())) {
            throw new ServiceException("项目计划结束日期不得早于开始日期");
        }
        e.setStage(OppStage.WON.getCode());
        e.setWinRate(OppStage.WON.getDefaultWinRate());
        e.setWeightedAmount(weighted(e.getExpectedAmount(), e.getWinRate()));
        e.setOrderNo(order.getOrderNo());
        e.setOrderId(order.getOrderId());
        e.setSignAmount(signAmount);
        e.setSignDate(signDate);
        e.setLastPushTime(new Date());
        oppMapper.updateById(e);
        log(e, from, OppStage.WON.getCode(), before, signAmount,
            StringUtils.blankToDefault(bo.getDescription(), "赢单，关联订单 " + order.getOrderNo() + "，签约金额 " + signAmount + " 元"));
        TsProject p = projectService.createFromOpportunity(e, bo.getPlanStartDate(), bo.getPlanEndDate(), bo.getDeliveryContent());
        todoService.done(TsConstants.TodoBiz.OPPORTUNITY, e.getOpportunityId());
        return p.getProjectId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void lose(TsOpportunityLoseBo bo) {
        TsOpportunity e = requireOperable(bo.getOpportunityId());
        requireOpen(e);
        if (!LOSE_REASONS.contains(bo.getLoseReason())) {
            throw new ServiceException("输单原因不合法");
        }
        if ("OTHER".equals(bo.getLoseReason()) && StringUtils.isBlank(bo.getLoseDesc())) {
            throw new ServiceException("输单原因为「其他」时须填写说明");
        }
        String from = e.getStage();
        e.setStage(OppStage.LOST.getCode());
        e.setWinRate(OppStage.LOST.getDefaultWinRate());
        e.setWeightedAmount(BigDecimal.ZERO);
        e.setLoseReason(bo.getLoseReason());
        e.setLoseDesc(bo.getLoseDesc());
        e.setLastPushTime(new Date());
        oppMapper.updateById(e);
        log(e, from, OppStage.LOST.getCode(), e.getExpectedAmount(), e.getExpectedAmount(),
            "输单（" + bo.getLoseReason() + "）" + StringUtils.blankToDefault(bo.getLoseDesc(), ""));
        todoService.cancel(TsConstants.TodoBiz.OPPORTUNITY, e.getOpportunityId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsOpportunity createFromClue(TsClue clue, TsClueConvertBo bo) {
        TsOpportunity e = new TsOpportunity();
        e.setOpportunityNo(bizNoService.nextDaily(TsConstants.SeqKey.OPPORTUNITY));
        e.setOpportunityName(StringUtils.isNotBlank(bo.getOpportunityName()) ? bo.getOpportunityName() : StringUtils.substring(clue.getClueName(), 0, 60));
        e.setClueId(clue.getClueId());
        e.setDemandId(clue.getDemandId());
        e.setCustomerName(clue.getCustomerName());
        e.setIndustryCode(clue.getIndustryCode());
        e.setStage(OppStage.CONTACT.getCode());
        e.setWinRate(OppStage.CONTACT.getDefaultWinRate());
        e.setExpectedAmount(bo.getExpectedAmount());
        e.setWeightedAmount(weighted(e.getExpectedAmount(), e.getWinRate()));
        e.setExpectedSignDate(bo.getExpectedSignDate());
        e.setCompetitors(bo.getCompetitors());
        e.setDecisionMaker(StringUtils.isNotBlank(bo.getDecisionMaker()) ? bo.getDecisionMaker() : clue.getContactName());
        e.setDecisionTitle(StringUtils.isNotBlank(bo.getDecisionTitle()) ? bo.getDecisionTitle() : clue.getContactTitle());
        e.setProductIds(joinIds(bo.getProductIds()));
        e.setOwnerUserId(clue.getOwnerUserId());
        e.setOwnerName(clue.getOwnerName());
        e.setOwnerDeptId(clue.getOwnerDeptId());
        e.setLastPushTime(new Date());
        oppMapper.insert(e);
        replaceMembers(e, bo.getMemberUserIds());
        log(e, null, e.getStage(), null, e.getExpectedAmount(), "由线索 " + clue.getClueNo() + " 转化");
        todoService.createForUser(TsConstants.EndType.ECO, null, "OPPORTUNITY_FOLLOW",
            "商机「" + e.getOpportunityName() + "」待推进", TsConstants.TodoBiz.OPPORTUNITY, e.getOpportunityId(), e.getOpportunityNo(),
            ROUTE_OPP, "ts:opportunity:push", e.getOwnerUserId(), LoginHelper.getUserId());
        return e;
    }

    // ------------------------------------------------------------------ private

    private LambdaQueryWrapper<TsOpportunity> buildWrapper(TsOpportunityQueryBo bo) {
        LambdaQueryWrapper<TsOpportunity> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsOpportunity::getOpportunityName, kw).or().like(TsOpportunity::getCustomerName, kw)
                .or().likeRight(TsOpportunity::getOpportunityNo, kw));
        }
        lqw.in(bo.getIndustryCodes() != null && !bo.getIndustryCodes().isEmpty(), TsOpportunity::getIndustryCode, bo.getIndustryCodes());
        lqw.in(bo.getStageList() != null && !bo.getStageList().isEmpty(), TsOpportunity::getStage, bo.getStageList());
        // F-17：列表 / 看板 / 导出默认排除已赢单（赢单后只在项目管理查看）；LOST 维持现状
        boolean explicitWon = bo.getStageList() != null && bo.getStageList().contains(OppStage.WON.getCode());
        if (!Boolean.TRUE.equals(bo.getIncludeWon()) && !explicitWon) {
            lqw.ne(TsOpportunity::getStage, OppStage.WON.getCode());
        }
        if (StringUtils.isNotBlank(bo.getRegion())) {
            // 与 W7 TsPerfService 区域口径一致：客户所属伙伴 region_city；'未知' = 无法关联到伙伴档案
            String region = StringUtils.substring(bo.getRegion().trim(), 0, 50);
            if ("未知".equals(region)) {
                lqw.notExists("select 1 from ts_partner pt where pt.del_flag = '0' and pt.partner_name = ts_opportunity.customer_name");
            } else {
                lqw.exists("select 1 from ts_partner pt where pt.del_flag = '0' and pt.partner_name = ts_opportunity.customer_name and pt.region_city = {0}", region);
            }
        }
        lqw.eq(bo.getOwnerUserId() != null, TsOpportunity::getOwnerUserId, bo.getOwnerUserId());
        lqw.ge(bo.getExpectedSignFrom() != null, TsOpportunity::getExpectedSignDate, bo.getExpectedSignFrom());
        lqw.le(bo.getExpectedSignTo() != null, TsOpportunity::getExpectedSignDate, bo.getExpectedSignTo());
        Long uid = LoginHelper.getUserId();
        if ("MINE".equals(bo.getQuick())) {
            lqw.eq(TsOpportunity::getOwnerUserId, uid);
        } else if ("DEPT".equals(bo.getQuick()) && LoginHelper.getDeptId() != null) {
            lqw.eq(TsOpportunity::getOwnerDeptId, LoginHelper.getDeptId());
        } else if ("ASSIST".equals(bo.getQuick())) {
            List<Long> ids = assistedIds(uid);
            if (ids.isEmpty()) {
                lqw.eq(TsOpportunity::getOpportunityId, -1L);
            } else {
                lqw.in(TsOpportunity::getOpportunityId, ids);
            }
        }
        applyScope(lqw);
        return lqw;
    }

    /** 数据范围：ALL 全量；DEPT 本部门 ∪ 本人相关；SELF 本人负责 ∪ 本人创建 ∪ 本人协同 */
    private void applyScope(LambdaQueryWrapper<TsOpportunity> lqw) {
        CrmScope.Level lv = CrmScope.level();
        if (lv == CrmScope.Level.ALL) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        Long deptId = LoginHelper.getDeptId();
        List<Long> assisted = assistedIds(uid);
        lqw.and(w -> {
            w.eq(TsOpportunity::getOwnerUserId, uid).or().eq(TsOpportunity::getCreateBy, uid);
            if (!assisted.isEmpty()) {
                w.or().in(TsOpportunity::getOpportunityId, assisted);
            }
            if (lv == CrmScope.Level.DEPT && deptId != null) {
                w.or().eq(TsOpportunity::getOwnerDeptId, deptId);
            }
        });
    }

    private List<Long> assistedIds(Long uid) {
        return memberMapper.selectList(Wrappers.<TsOpportunityMember>lambdaQuery()
                .select(TsOpportunityMember::getOpportunityId).eq(TsOpportunityMember::getUserId, uid))
            .stream().map(TsOpportunityMember::getOpportunityId).distinct().collect(Collectors.toList());
    }

    private void applyOrder(LambdaQueryWrapper<TsOpportunity> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.contains(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "expectedAmount" -> lqw.orderBy(true, asc, TsOpportunity::getExpectedAmount);
                case "weightedAmount" -> lqw.orderBy(true, asc, TsOpportunity::getWeightedAmount);
                case "expectedSignDate" -> lqw.orderBy(true, asc, TsOpportunity::getExpectedSignDate);
                case "stage" -> lqw.orderBy(true, asc, TsOpportunity::getStage);
                case "lastPushTime" -> lqw.orderBy(true, asc, TsOpportunity::getLastPushTime);
                default -> lqw.orderBy(true, asc, TsOpportunity::getCreateTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            pageQuery.setOrderByColumn(null);
            lqw.orderByDesc(TsOpportunity::getCreateTime);
        }
    }

    private void enrich(TsOpportunityVo vo) {
        vo.setIndustryName(IndustryEnum.labelOf(vo.getIndustryCode()));
        if (vo.getOwnerDeptId() != null) {
            vo.setOwnerDeptName(deptService.selectDeptNameByIds(String.valueOf(vo.getOwnerDeptId())));
        }
        if (vo.getCreateBy() != null) {
            vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
        }
        Date base = vo.getLastPushTime() != null ? vo.getLastPushTime() : vo.getCreateTime();
        vo.setStageDays(base == null ? 0 : (int) ((System.currentTimeMillis() - base.getTime()) / 86400000L));
        vo.setCanEdit(CrmScope.canOperate(vo.getOwnerUserId(), vo.getOwnerDeptId(), vo.getCreateBy()) && !OppStage.of(vo.getStage()).isFinal());
    }

    private void validateCommon(TsOpportunityBo bo) {
        if (!IndustryEnum.isValid(bo.getIndustryCode())) {
            throw new ServiceException("所属行业不合法");
        }
        if (bo.getMemberUserIds() != null && bo.getMemberUserIds().size() > MAX_MEMBERS) {
            throw new ServiceException("协同人不超过 " + MAX_MEMBERS + " 人");
        }
    }

    private void fillOwner(TsOpportunity e, Long ownerUserId) {
        Long uid = ownerUserId != null ? ownerUserId : LoginHelper.getUserId();
        SysUserVo u = sysUserService.selectUserById(uid);
        if (u == null) {
            throw new ServiceException("负责人不存在");
        }
        e.setOwnerUserId(u.getUserId());
        e.setOwnerName(u.getNickName());
        e.setOwnerDeptId(u.getDeptId());
    }

    /** 协同人全量覆盖：OWNER 行始终保留（与负责人同步），ASSIST 行按入参重建 */
    private void replaceMembers(TsOpportunity e, List<Long> assistIds) {
        memberMapper.delete(Wrappers.<TsOpportunityMember>lambdaQuery().eq(TsOpportunityMember::getOpportunityId, e.getOpportunityId()));
        TsOpportunityMember owner = new TsOpportunityMember();
        owner.setOpportunityId(e.getOpportunityId());
        owner.setUserId(e.getOwnerUserId());
        owner.setUserName(e.getOwnerName());
        owner.setMemberRole(ROLE_OWNER);
        memberMapper.insert(owner);
        if (assistIds == null) {
            return;
        }
        List<Long> distinct = assistIds.stream().filter(Objects::nonNull).distinct()
            .filter(id -> !Objects.equals(id, e.getOwnerUserId())).toList();
        if (distinct.size() > MAX_MEMBERS) {
            throw new ServiceException("协同人不超过 " + MAX_MEMBERS + " 人");
        }
        for (Long id : distinct) {
            String name = userService.selectNicknameById(id);
            if (StringUtils.isBlank(name)) {
                throw new ServiceException("协同人不存在：" + id);
            }
            TsOpportunityMember m = new TsOpportunityMember();
            m.setOpportunityId(e.getOpportunityId());
            m.setUserId(id);
            m.setUserName(name);
            m.setMemberRole(ROLE_ASSIST);
            memberMapper.insert(m);
        }
    }

    private void syncOwnerMember(TsOpportunity e) {
        memberMapper.delete(Wrappers.<TsOpportunityMember>lambdaQuery()
            .eq(TsOpportunityMember::getOpportunityId, e.getOpportunityId()).eq(TsOpportunityMember::getMemberRole, ROLE_OWNER));
        memberMapper.delete(Wrappers.<TsOpportunityMember>lambdaQuery()
            .eq(TsOpportunityMember::getOpportunityId, e.getOpportunityId()).eq(TsOpportunityMember::getUserId, e.getOwnerUserId()));
        TsOpportunityMember owner = new TsOpportunityMember();
        owner.setOpportunityId(e.getOpportunityId());
        owner.setUserId(e.getOwnerUserId());
        owner.setUserName(e.getOwnerName());
        owner.setMemberRole(ROLE_OWNER);
        memberMapper.insert(owner);
    }

    private void log(TsOpportunity e, String from, String to, BigDecimal before, BigDecimal after, String desc) {
        TsOpportunityStageLog l = new TsOpportunityStageLog();
        l.setOpportunityId(e.getOpportunityId());
        l.setFromStage(from);
        l.setToStage(to);
        l.setAmountBefore(before);
        l.setAmountAfter(after);
        l.setDescription(StringUtils.substring(desc, 0, 500));
        l.setOperatorId(LoginHelper.getUserId());
        l.setOperatorName(LoginHelper.getLoginUser().getNickname());
        l.setOperateTime(new Date());
        stageLogMapper.insert(l);
    }

    private P1OrderDTO requireOrder(String orderNo, Long selfId) {
        P1OrderDTO order = orderGateway.getByNo(orderNo.trim());
        if (order == null) {
            throw new ServiceException("一期订单不存在：" + orderNo);
        }
        boolean taken = oppMapper.exists(Wrappers.<TsOpportunity>lambdaQuery()
            .eq(TsOpportunity::getOrderNo, order.getOrderNo()).eq(TsOpportunity::getStage, OppStage.WON.getCode())
            .ne(TsOpportunity::getOpportunityId, selfId));
        if (taken) {
            throw new ServiceException("该订单已被其他赢单商机关联");
        }
        return order;
    }

    private TsOpportunity requireOperable(Long opportunityId) {
        TsOpportunity e = oppMapper.selectById(opportunityId);
        if (e == null) {
            throw new ServiceException("商机不存在");
        }
        if (!CrmScope.canOperate(e.getOwnerUserId(), e.getOwnerDeptId(), e.getCreateBy()) && !isAssist(opportunityId)) {
            throw new ServiceException("仅负责人、协同人或本部门负责人可操作该商机");
        }
        return e;
    }

    private void checkVisible(Long ownerUserId, Long ownerDeptId, Long createBy, Long opportunityId) {
        if (!CrmScope.canOperate(ownerUserId, ownerDeptId, createBy) && !isAssist(opportunityId)) {
            throw new ServiceException("无权查看该商机");
        }
    }

    private boolean isAssist(Long opportunityId) {
        return memberMapper.exists(Wrappers.<TsOpportunityMember>lambdaQuery()
            .eq(TsOpportunityMember::getOpportunityId, opportunityId).eq(TsOpportunityMember::getUserId, LoginHelper.getUserId()));
    }

    private static void requireOpen(TsOpportunity e) {
        OppStage s = OppStage.of(e.getStage());
        if (s == null || s.isFinal()) {
            throw new ServiceException("商机已" + OppStage.labelOf(e.getStage()) + "，不可再变更");
        }
    }

    private static BigDecimal weighted(BigDecimal amount, Integer winRate) {
        if (amount == null || winRate == null) {
            return null;
        }
        return amount.multiply(BigDecimal.valueOf(winRate)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    private static String joinIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return null;
        }
        return ids.stream().filter(Objects::nonNull).distinct().map(String::valueOf).collect(Collectors.joining(","));
    }
}
