package org.dromara.trustspace.demand.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.DeptService;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.ApproveActionEnum;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.service.*;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.demand.domain.TsDemand;
import org.dromara.trustspace.demand.domain.TsDemandClaim;
import org.dromara.trustspace.demand.domain.TsDemandFollow;
import org.dromara.trustspace.demand.domain.TsMatchLog;
import org.dromara.trustspace.demand.domain.bo.*;
import org.dromara.trustspace.demand.domain.vo.*;
import org.dromara.trustspace.common.enums.*;
import org.dromara.trustspace.demand.mapper.TsDemandClaimMapper;
import org.dromara.trustspace.demand.mapper.TsDemandFollowMapper;
import org.dromara.trustspace.demand.mapper.TsDemandMapper;
import org.dromara.trustspace.demand.mapper.TsMatchLogMapper;
import org.dromara.trustspace.demand.service.ITsDemandService;
import org.dromara.trustspace.demand.service.support.DemandClueSupport;
import org.dromara.trustspace.demand.service.support.DemandMatchSupport;
import org.dromara.trustspace.demand.domain.vo.TsDemandRefSolutionVo;
import org.dromara.trustspace.reslib.domain.TsSolution;
import org.dromara.trustspace.reslib.domain.TsSolutionRef;
import org.dromara.trustspace.reslib.mapper.TsSolutionMapper;
import org.dromara.trustspace.reslib.mapper.TsSolutionRefMapper;
import org.dromara.trustspace.shelf.domain.TsDemandShelf;
import org.dromara.trustspace.shelf.mapper.TsDemandShelfMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 需求域服务实现
 * <p>
 * 状态机：DRAFT →(录入/门户发布) UNCLAIMED →(认领) FOLLOWING →(释放) UNCLAIMED；FOLLOWING/UNCLAIMED →(关闭) CLOSED。
 * 发布到需求超市：写 ts_demand_shelf(PENDING/AUDITING) + 待办 ts_admin（审核由 W1 完成，本服务只做发布 / 撤回）。
 * 转线索：JdbcTemplate 直插 ts_clue（W5 实体未合入前的过渡方案）并回填 clue_id。
 * 版本：v2.2.0  创建：AI研发（W4）  日期：2026-12-11
 * 修改记录：2026-12-13 v2.2.0 W4 R7：F-12 未发布需求（无 ON/AUDITING 上架记录）仅创建人可见可跟进、认领只允许 shelf ON（claim/canClaim/canFollow/applyScope/
 *          marketPage/checkReadable 同口径）；F-13 canPublish 在 ON/AUDITING 恒 false；F-17 已转线索需求默认排除（QueryBo.converted=true 只看已转化，
 *          stats total 同口径）；与 W1 F-5 协同 ROUTE_SHELF_AUDIT → /space-admin/shelf/manage
 *          2026-12-13 v2.1.0 架构师 F-15：新增 portalPublish（门户发布 = 创建 + 申请上架）/ portalMine（本人门户需求 + 审核状态）；
 *          门户发布的需求 owner_dept 不再回落到访客部门（置空 = 未分配，任意客户经理部门可见可认领），需求库 / 超市部门范围纳入未分配需求
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsDemandServiceImpl implements ITsDemandService {

    private static final String BIZ_SHELF = TsConstants.ApproveBiz.DEMAND_SHELF;
    private static final String BIZ_DEMAND = "DEMAND";
    private static final String ATTACH_FIELD = "material";
    private static final String ROUTE_LIBRARY = "/eco-admin/demand/library";
    private static final String ROUTE_MARKET = "/eco-admin/demand/market";
    /** R7 与 W1 F-5 协同：审批入口并入「上架管理」/space-admin/shelf/manage（旧 /shelf/audit 由 W1 设为 redirect），perms 不变 */
    private static final String ROUTE_SHELF_AUDIT = "/space-admin/shelf/manage";
    /**
     * F-12「已发布」口径：ts_demand_shelf 存在 shelf_status ∈ (ON, AUDITING) 的记录（与 enrichList / activeShelf 一致；
     * (space_id, demand_id) 唯一，实践中每个需求仅一条上架记录）。用于列表 wrapper 的 EXISTS 子查询，表名不带别名（MP 单表查询）。
     */
    private static final String PUBLISHED_EXISTS_SQL =
        "select 1 from ts_demand_shelf s where s.demand_id = ts_demand.demand_id and s.shelf_status in ('ON','AUDITING')";
    private static final Set<String> ALL_SCOPE_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final Set<String> LEADER_ROLES = Set.of("ts_dept_leader");
    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "createTime", "create_time", "urgency", "urgency", "demandStatus", "demand_status",
        "lastFollowTime", "last_follow_time", "expectedValue", "expected_value", "claimTime", "claim_time");

    private final TsDemandMapper demandMapper;
    private final TsDemandFollowMapper followMapper;
    private final TsDemandClaimMapper claimMapper;
    private final TsMatchLogMapper matchLogMapper;
    private final TsDemandShelfMapper shelfMapper;
    /** W3 方案库只读（关联方案展示） */
    private final TsSolutionRefMapper solutionRefMapper;
    private final TsSolutionMapper solutionMapper;
    private final BizNoService bizNoService;
    private final AttachmentService attachmentService;
    private final ApproveLogService approveLogService;
    private final TodoService todoService;
    private final SensitiveLogService sensitiveLogService;
    private final UserService userService;
    private final DeptService deptService;
    private final DemandMatchSupport matchSupport;
    private final DemandClueSupport clueSupport;

    // ================================================================== 查询

    @Override
    public TableDataInfo<TsDemandVo> page(TsDemandQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsDemand> lqw = buildWrapper(bo);
        applyScope(lqw, bo);
        applyOrder(lqw, pageQuery);
        Page<TsDemandVo> page = demandMapper.selectVoPage(pageQuery.build(), lqw);
        enrichList(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public TableDataInfo<TsDemandVo> marketPage(TsDemandQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsDemand> lqw = buildWrapper(bo);
        // F-17：已转为线索的需求在需求超市所有页签排除（忽略 converted 入参）
        lqw.isNull(TsDemand::getClueId);
        String tab = StringUtils.defaultIfBlank(bo.getTab(), "UNCLAIMED").toUpperCase();
        Long uid = LoginHelper.getUserId();
        Long deptId = LoginHelper.getDeptId();
        switch (tab) {
            case "CLAIMED" -> {
                lqw.eq(TsDemand::getDemandStatus, DemandStatusEnum.FOLLOWING.getCode());
                if (!isAllScope()) {
                    lqw.eq(TsDemand::getClaimDeptId, deptId);
                    // F-12：未发布（无 ON/AUDITING 上架记录）的需求仅创建人 / 认领人本人可见
                    lqw.and(w -> w.exists(PUBLISHED_EXISTS_SQL).or().eq(TsDemand::getCreateBy, uid).or().eq(TsDemand::getClaimUserId, uid));
                }
            }
            case "MINE" -> lqw.eq(TsDemand::getClaimUserId, uid).in(TsDemand::getDemandStatus,
                DemandStatusEnum.FOLLOWING.getCode(), DemandStatusEnum.CLOSED.getCode());
            default -> {
                lqw.eq(TsDemand::getDemandStatus, DemandStatusEnum.UNCLAIMED.getCode());
                // 待认领：按部门分发（未分配部门的门户需求对所有部门可见）；管理员 / 操作员可见全部
                if (!isAllScope()) {
                    lqw.and(w -> w.eq(TsDemand::getOwnerDeptId, deptId).or().isNull(TsDemand::getOwnerDeptId));
                    // F-12：未发布需求仅创建人可见（发布审核通过 → shelf ON 后其他部门成员才能看到并认领）
                    lqw.and(w -> w.exists(PUBLISHED_EXISTS_SQL).or().eq(TsDemand::getCreateBy, uid));
                }
            }
        }
        applyOrder(lqw, pageQuery);
        Page<TsDemandVo> page = demandMapper.selectVoPage(pageQuery.build(), lqw);
        enrichList(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public Map<String, Long> stats(TsDemandQueryBo bo) {
        LambdaQueryWrapper<TsDemand> lqw = Wrappers.lambdaQuery();
        lqw.eq(bo != null && bo.getSpaceId() != null, TsDemand::getSpaceId, bo == null ? null : bo.getSpaceId());
        applyScope(lqw, bo == null ? new TsDemandQueryBo() : bo);
        List<TsDemand> all = demandMapper.selectList(lqw.select(TsDemand::getDemandStatus, TsDemand::getMarketFlag, TsDemand::getClueId));
        // F-17：total / 各状态与默认列表口径一致（排除已转化）；toClue 单独给出已转化数（供「已转化」页签角标）
        List<TsDemand> active = all.stream().filter(d -> d.getClueId() == null).toList();
        Map<String, Long> m = new LinkedHashMap<>();
        m.put("total", (long) active.size());
        for (DemandStatusEnum s : DemandStatusEnum.values()) {
            m.put(s.getCode(), active.stream().filter(d -> s.getCode().equals(d.getDemandStatus())).count());
        }
        m.put("market", active.stream().filter(d -> TsConstants.YES.equals(d.getMarketFlag())).count());
        m.put("toClue", all.stream().filter(d -> d.getClueId() != null).count());
        return m;
    }

    @Override
    public TsDemandVo getById(Long demandId) {
        TsDemandVo vo = demandMapper.selectVoById(demandId);
        if (vo == null) {
            throw new ServiceException("需求不存在");
        }
        checkReadable(vo);
        enrichList(List.of(vo));
        vo.setFollows(followMapper.selectVoList(Wrappers.<TsDemandFollow>lambdaQuery()
            .eq(TsDemandFollow::getDemandId, demandId).orderByDesc(TsDemandFollow::getFollowTime)));
        vo.getFollows().forEach(f -> f.setFollowTypeName(FollowTypeEnum.labelOf(f.getFollowType())));
        vo.setClaims(claimMapper.selectVoList(Wrappers.<TsDemandClaim>lambdaQuery()
            .eq(TsDemandClaim::getDemandId, demandId).orderByDesc(TsDemandClaim::getClaimTime)));
        List<TsMatchLogVo> hist = matchHistory(demandId);
        vo.setLastMatch(hist.isEmpty() ? null : hist.get(0));
        vo.setRefSolutions(refSolutions(demandId));
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.DEMAND, demandId, ATTACH_FIELD));
        return vo;
    }

    /** 关联方案：ts_solution_ref(demand_id) ⋈ ts_solution，只读；方案被删除（逻辑删）时仍保留引用行但方案字段为空 */
    private List<TsDemandRefSolutionVo> refSolutions(Long demandId) {
        List<TsSolutionRef> refs = solutionRefMapper.selectList(Wrappers.<TsSolutionRef>lambdaQuery()
            .eq(TsSolutionRef::getDemandId, demandId).orderByDesc(TsSolutionRef::getRefTime));
        if (refs.isEmpty()) {
            return Collections.emptyList();
        }
        Set<Long> sids = refs.stream().map(TsSolutionRef::getSolutionId).collect(Collectors.toSet());
        Map<Long, TsSolution> sm = solutionMapper.selectList(Wrappers.<TsSolution>lambdaQuery().in(TsSolution::getSolutionId, sids))
            .stream().collect(Collectors.toMap(TsSolution::getSolutionId, Function.identity(), (a, b) -> a));
        List<TsDemandRefSolutionVo> out = new ArrayList<>(refs.size());
        for (TsSolutionRef r : refs) {
            TsDemandRefSolutionVo v = new TsDemandRefSolutionVo();
            v.setRefId(r.getRefId());
            v.setSolutionId(r.getSolutionId());
            v.setRefUserId(r.getRefUserId());
            v.setRefUserName(r.getRefUserId() == null ? null : userService.selectNicknameById(r.getRefUserId()));
            v.setRefTime(r.getRefTime());
            TsSolution s = sm.get(r.getSolutionId());
            if (s != null) {
                v.setSolutionNo(s.getSolutionNo());
                v.setSolutionName(s.getSolutionName());
                v.setIndustryCode(s.getIndustryCode());
                v.setIndustryName(IndustryEnum.labelOf(s.getIndustryCode()));
                v.setSceneSummary(StringUtils.substring(s.getSceneSummary(), 0, 120));
                v.setPublishStatus(s.getPublishStatus());
                v.setOwnerName(s.getOwnerName());
            }
            out.add(v);
        }
        return out;
    }

    @Override
    public String viewContactPhone(Long demandId) {
        TsDemand d = mustGet(demandId);
        checkReadable(MapstructUtils.convert(d, TsDemandVo.class));
        sensitiveLogService.record("VIEW_PLAIN", BIZ_DEMAND, demandId, "contactPhone", d.getSpaceId(), d.getDemandNo());
        return d.getContactPhone();
    }

    // ================================================================== 录入 / 编辑

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsDemandBo bo) {
        validate(bo);
        TsDemand e = MapstructUtils.convert(bo, TsDemand.class);
        e.setDemandId(null);
        e.setDemandNo(bizNoService.nextDaily(TsConstants.SeqKey.DEMAND));
        e.setDemandSource(DemandSourceEnum.STAFF.getCode());
        e.setSpaceId(SpaceContext.of(bo.getSpaceId()));
        fillOwnerDept(e, bo.getOwnerDeptId());
        e.setUrgency(StringUtils.defaultIfBlank(e.getUrgency(), UrgencyEnum.MEDIUM.getCode()));
        e.setMarketFlag(TsConstants.NO);
        e.setFollowCount(0);
        boolean draft = Boolean.TRUE.equals(bo.getSaveAsDraft());
        e.setDemandStatus(draft ? DemandStatusEnum.DRAFT.getCode() : DemandStatusEnum.UNCLAIMED.getCode());
        demandMapper.insert(e);
        saveAttachments(e.getDemandId(), bo.getAttachmentOssIds());
        if (!draft) {
            systemFollow(e, "需求录入并进入待认领队列");
            notifyDeptUnclaimed(e);
        }
        return e.getDemandId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long createFromPortal(TsDemandBo bo) {
        validate(bo);
        TsDemand e = MapstructUtils.convert(bo, TsDemand.class);
        e.setDemandId(null);
        e.setDemandNo(bizNoService.nextDaily(TsConstants.SeqKey.DEMAND));
        e.setDemandSource(DemandSourceEnum.PORTAL.getCode());
        e.setSpaceId(SpaceContext.of(bo.getSpaceId()));
        e.setProposerType(StringUtils.defaultIfBlank(e.getProposerType(), "CUSTOMER"));
        // 门户访客不属于任何客户经理部门：未显式指定时 owner_dept 置空（未分配），由各部门客户经理 / 部门负责人认领
        e.setOwnerDeptId(bo.getOwnerDeptId());
        e.setOwnerDeptName(bo.getOwnerDeptId() == null ? null : deptService.selectDeptNameByIds(String.valueOf(bo.getOwnerDeptId())));
        e.setUrgency(StringUtils.defaultIfBlank(e.getUrgency(), UrgencyEnum.MEDIUM.getCode()));
        e.setMarketFlag(TsConstants.NO);
        e.setFollowCount(0);
        e.setDemandStatus(DemandStatusEnum.UNCLAIMED.getCode());
        e.setPublishUserId(LoginHelper.isLogin() ? LoginHelper.getUserId() : null);
        e.setPublishTime(new Date());
        demandMapper.insert(e);
        saveAttachments(e.getDemandId(), bo.getAttachmentOssIds());
        systemFollow(e, "门户发布需求，自动进入待认领队列");
        notifyDeptUnclaimed(e);
        return e.getDemandId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsDemandBo bo) {
        validate(bo);
        TsDemand e = mustGet(bo.getDemandId());
        if (!canEdit(e)) {
            throw new ServiceException("仅录入人 / 认领人 / 管理员可编辑，且已关闭需求不可编辑");
        }
        String keepNo = e.getDemandNo();
        String keepStatus = e.getDemandStatus();
        String keepSource = e.getDemandSource();
        Long keepSpace = e.getSpaceId();
        String keepPhone = e.getContactPhone();
        MapstructUtils.convert(bo, e);
        // 列表 / 详情返回脱敏手机号，前端编辑未改动时传空 → 保留原值
        if (StringUtils.isBlank(bo.getContactPhone())) {
            e.setContactPhone(keepPhone);
        }
        e.setDemandNo(keepNo);
        e.setDemandSource(keepSource);
        e.setSpaceId(bo.getSpaceId() != null ? bo.getSpaceId() : keepSpace);
        if (bo.getOwnerDeptId() != null && !Objects.equals(bo.getOwnerDeptId(), e.getOwnerDeptId())) {
            fillOwnerDept(e, bo.getOwnerDeptId());
        }
        // 草稿「保存并提交」→ 进入待认领
        boolean promote = DemandStatusEnum.DRAFT.getCode().equals(keepStatus) && !Boolean.TRUE.equals(bo.getSaveAsDraft());
        e.setDemandStatus(promote ? DemandStatusEnum.UNCLAIMED.getCode() : keepStatus);
        demandMapper.updateById(e);
        if (bo.getAttachmentOssIds() != null) {
            saveAttachments(e.getDemandId(), bo.getAttachmentOssIds());
        }
        if (promote) {
            systemFollow(e, "草稿提交，进入待认领队列");
            notifyDeptUnclaimed(e);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void removeDraft(Long demandId) {
        TsDemand e = mustGet(demandId);
        if (!DemandStatusEnum.DRAFT.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException("仅草稿可删除");
        }
        if (!Objects.equals(e.getCreateBy(), LoginHelper.getUserId()) && !isAllScope()) {
            throw new ServiceException("仅本人可删除草稿");
        }
        demandMapper.deleteById(demandId);
        attachmentService.removeByBiz(TsConstants.AttachBiz.DEMAND, demandId);
    }

    // ================================================================== 认领 / 释放 / 跟进 / 关闭

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void claim(TsDemandActionBo bo) {
        TsDemand e = mustGet(bo.getDemandId());
        if (!DemandStatusEnum.UNCLAIMED.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException(e.getClaimUserName() != null ? "该需求已被「" + e.getClaimUserName() + "」认领" : "仅待认领状态的需求可认领");
        }
        Long deptId = LoginHelper.getDeptId();
        if (!isAllScope() && e.getOwnerDeptId() != null && !Objects.equals(e.getOwnerDeptId(), deptId)) {
            throw new ServiceException("该需求分发至「" + e.getOwnerDeptName() + "」，仅该部门可认领");
        }
        // F-12：仅需求超市已上架（shelf ON）的需求可认领；内部录入的需求也须先发布并经 ts_admin 审核通过
        TsDemandShelf shelf = activeShelf(e.getDemandId());
        if (shelf == null || !"ON".equals(shelf.getShelfStatus())) {
            throw new ServiceException("需求尚未发布到需求超市，不可认领");
        }
        // 乐观锁：以状态为条件更新，防并发重复认领
        TsDemand upd = new TsDemand();
        upd.setDemandStatus(DemandStatusEnum.FOLLOWING.getCode());
        upd.setClaimDeptId(deptId);
        upd.setClaimDeptName(LoginHelper.getDeptName());
        upd.setClaimUserId(LoginHelper.getUserId());
        upd.setClaimUserName(LoginHelper.getLoginUser().getNickname());
        upd.setClaimTime(new Date());
        int n = demandMapper.update(upd, Wrappers.<TsDemand>lambdaUpdate()
            .eq(TsDemand::getDemandId, e.getDemandId()).eq(TsDemand::getDemandStatus, DemandStatusEnum.UNCLAIMED.getCode()));
        if (n == 0) {
            throw new ServiceException("该需求刚被他人认领，请刷新");
        }
        TsDemandClaim c = new TsDemandClaim();
        c.setDemandId(e.getDemandId());
        c.setClaimDeptId(deptId);
        c.setClaimDeptName(LoginHelper.getDeptName());
        c.setClaimUserId(LoginHelper.getUserId());
        c.setClaimUserName(LoginHelper.getLoginUser().getNickname());
        c.setClaimTime(new Date());
        claimMapper.insert(c);
        e.setDemandStatus(DemandStatusEnum.FOLLOWING.getCode());
        systemFollow(e, LoginHelper.getLoginUser().getNickname() + " 认领了需求");
        todoService.done(BIZ_DEMAND, e.getDemandId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void release(TsDemandActionBo bo) {
        TsDemand e = mustGet(bo.getDemandId());
        if (!DemandStatusEnum.FOLLOWING.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException("仅跟进中的需求可释放");
        }
        boolean mine = Objects.equals(e.getClaimUserId(), LoginHelper.getUserId());
        if (!mine && !isAllScope() && !isDeptLeaderOf(e.getClaimDeptId())) {
            throw new ServiceException("仅认领人本人、其部门负责人或管理员可释放");
        }
        if (StringUtils.isBlank(bo.getReason())) {
            throw new ServiceException("释放原因必填");
        }
        TsDemandClaim last = claimMapper.selectOne(Wrappers.<TsDemandClaim>lambdaQuery()
            .eq(TsDemandClaim::getDemandId, e.getDemandId()).isNull(TsDemandClaim::getReleaseTime)
            .orderByDesc(TsDemandClaim::getClaimTime).last("limit 1"));
        if (last != null) {
            last.setReleaseTime(new Date());
            last.setReleaseReason(bo.getReason());
            claimMapper.updateById(last);
        }
        String who = e.getClaimUserName();
        e.setDemandStatus(DemandStatusEnum.UNCLAIMED.getCode());
        e.setClaimDeptId(null);
        e.setClaimDeptName(null);
        e.setClaimUserId(null);
        e.setClaimUserName(null);
        e.setClaimTime(null);
        demandMapper.update(e, Wrappers.<TsDemand>lambdaUpdate().eq(TsDemand::getDemandId, e.getDemandId())
            .set(TsDemand::getClaimDeptId, null).set(TsDemand::getClaimDeptName, null).set(TsDemand::getClaimUserId, null)
            .set(TsDemand::getClaimUserName, null).set(TsDemand::getClaimTime, null));
        systemFollow(e, "释放认领（原认领人：" + who + "）：" + bo.getReason());
        notifyDeptUnclaimed(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long follow(TsDemandFollowBo bo) {
        TsDemand e = mustGet(bo.getDemandId());
        if (!DemandStatusEnum.FOLLOWING.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException("仅跟进中的需求可添加跟进记录");
        }
        TsDemandShelf shelf = activeShelf(e.getDemandId());
        if (!canFollow(e, shelf)) {
            throw new ServiceException(isPublished(shelf) ? "仅认领人、其部门负责人或管理员可跟进" : "需求尚未发布到需求超市，仅创建人可跟进");
        }
        FollowTypeEnum ft = FollowTypeEnum.of(bo.getFollowType());
        if (ft == null || ft == FollowTypeEnum.SYSTEM) {
            throw new ServiceException("跟进方式不合法");
        }
        TsDemandFollow f = newFollow(e.getDemandId(), ft.getCode(), bo.getContent());
        f.setNextTime(bo.getNextTime());
        followMapper.insert(f);
        bumpFollow(e);
        return f.getFollowId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void close(TsDemandActionBo bo) {
        TsDemand e = mustGet(bo.getDemandId());
        if (DemandStatusEnum.CLOSED.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException("需求已关闭");
        }
        if (!canClose(e)) {
            throw new ServiceException("仅录入人 / 认领人 / 部门负责人 / 管理员可关闭");
        }
        if (StringUtils.isBlank(bo.getReason())) {
            throw new ServiceException("关闭原因必填");
        }
        String from = e.getDemandStatus();
        e.setDemandStatus(DemandStatusEnum.CLOSED.getCode());
        e.setCloseReason(bo.getReason());
        demandMapper.updateById(e);
        systemFollow(e, "关闭需求（" + DemandStatusEnum.labelOf(from) + " → 已关闭）：" + bo.getReason());
        todoService.cancel(BIZ_DEMAND, e.getDemandId());
        // 审核中的超市发布一并撤回
        TsDemandShelf s = activeShelf(e.getDemandId());
        if (s != null && "AUDITING".equals(s.getShelfStatus())) {
            s.setShelfStatus("OFF");
            s.setOffTime(new Date());
            shelfMapper.updateById(s);
            approveLogService.record(BIZ_SHELF, s.getShelfId(), "发布需求", ApproveActionEnum.WITHDRAW, "AUDITING", "OFF", "需求关闭，自动撤回发布");
            todoService.cancel(BIZ_SHELF, s.getShelfId());
        }
    }

    // ================================================================== 发布到需求超市

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long portalPublish(TsDemandBo bo) {
        if (bo.getSpaceId() == null) {
            throw new ServiceException("请指定发布到的子空间");
        }
        bo.setSaveAsDraft(false);
        Long demandId = createFromPortal(bo);
        TsDemandPublishBo pb = new TsDemandPublishBo();
        pb.setDemandId(demandId);
        pb.setSpaceId(bo.getSpaceId());
        pb.setShelfDesc(StringUtils.substring(bo.getDescription(), 0, 300));
        publish(pb);
        return demandId;
    }

    @Override
    public List<TsDemandMineVo> portalMine(Long spaceId) {
        Long uid = LoginHelper.getUserId();
        List<TsDemand> list = demandMapper.selectList(Wrappers.<TsDemand>lambdaQuery()
            .eq(TsDemand::getSpaceId, spaceId).eq(TsDemand::getPublishUserId, uid)
            .eq(TsDemand::getDemandSource, DemandSourceEnum.PORTAL.getCode())
            .orderByDesc(TsDemand::getCreateTime).last("limit 100"));
        List<TsDemandMineVo> out = new ArrayList<>(list.size());
        for (TsDemand d : list) {
            TsDemandMineVo v = new TsDemandMineVo();
            v.setDemandId(d.getDemandId());
            v.setDemandNo(d.getDemandNo());
            v.setDemandName(d.getDemandName());
            v.setIndustryCode(d.getIndustryCode());
            v.setDemandType(d.getDemandType());
            v.setUrgency(d.getUrgency());
            v.setBudgetMin(d.getBudgetMin());
            v.setBudgetMax(d.getBudgetMax());
            v.setDescription(d.getDescription());
            v.setDemandStatus(d.getDemandStatus());
            v.setFollowCount(d.getFollowCount());
            v.setPublishTime(d.getPublishTime());
            v.setCreateTime(d.getCreateTime());
            TsDemandShelf s = shelfMapper.selectOne(Wrappers.<TsDemandShelf>lambdaQuery()
                .eq(TsDemandShelf::getSpaceId, spaceId).eq(TsDemandShelf::getDemandId, d.getDemandId()).last("limit 1"));
            if (s != null) {
                v.setShelfStatus(s.getShelfStatus());
                v.setAuditStatus(s.getAuditStatus());
                v.setAuditRemark(s.getAuditRemark());
            }
            out.add(v);
        }
        return out;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long publish(TsDemandPublishBo bo) {
        TsDemand e = mustGet(bo.getDemandId());
        if (DemandStatusEnum.DRAFT.getCode().equals(e.getDemandStatus()) || DemandStatusEnum.CLOSED.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException("草稿 / 已关闭的需求不能发布到需求超市");
        }
        if (!canPublish(e)) {
            throw new ServiceException("仅录入人 / 认领人 / 管理员可发布");
        }
        Long spaceId = bo.getSpaceId() != null ? bo.getSpaceId() : (e.getSpaceId() != null ? e.getSpaceId() : SpaceContext.current());
        if (spaceId == null) {
            throw new ServiceException("请指定发布到的子空间");
        }
        TsDemandShelf exist = shelfMapper.selectOne(Wrappers.<TsDemandShelf>lambdaQuery()
            .eq(TsDemandShelf::getSpaceId, spaceId).eq(TsDemandShelf::getDemandId, e.getDemandId()).last("limit 1"));
        if (exist != null && ("AUDITING".equals(exist.getShelfStatus()) || "ON".equals(exist.getShelfStatus()))) {
            throw new ServiceException("AUDITING".equals(exist.getShelfStatus()) ? "该需求已在审核中，请勿重复发布" : "该需求已在需求超市上架");
        }
        TsDemandShelf s = exist != null ? exist : new TsDemandShelf();
        s.setSpaceId(spaceId);
        s.setDemandId(e.getDemandId());
        s.setSortNo(bo.getSortNo() != null ? bo.getSortNo() : 100);
        s.setValidUntil(bo.getValidUntil());
        s.setShelfDesc(StringUtils.defaultIfBlank(bo.getShelfDesc(), StringUtils.substring(e.getDescription(), 0, 300)));
        s.setAuditStatus("PENDING");
        s.setAuditUserId(null);
        s.setAuditTime(null);
        s.setAuditRemark(null);
        s.setShelfStatus("AUDITING");
        s.setPublishTime(null);
        s.setOffTime(null);
        if (exist != null) {
            // 架构师修正（W1 R3 联调发现）：MP updateById 忽略 null 字段，被驳回记录复用时旧 audit_* / publish_time / off_time 会残留，
            // 这里用 LambdaUpdateWrapper 显式置空
            shelfMapper.update(null, Wrappers.<TsDemandShelf>lambdaUpdate()
                .eq(TsDemandShelf::getShelfId, s.getShelfId())
                .set(TsDemandShelf::getSortNo, s.getSortNo())
                .set(TsDemandShelf::getValidUntil, s.getValidUntil())
                .set(TsDemandShelf::getShelfDesc, s.getShelfDesc())
                .set(TsDemandShelf::getAuditStatus, s.getAuditStatus())
                .set(TsDemandShelf::getAuditUserId, null)
                .set(TsDemandShelf::getAuditTime, null)
                .set(TsDemandShelf::getAuditRemark, null)
                .set(TsDemandShelf::getShelfStatus, s.getShelfStatus())
                .set(TsDemandShelf::getPublishTime, null)
                .set(TsDemandShelf::getOffTime, null));
        } else {
            shelfMapper.insert(s);
        }
        if (e.getSpaceId() == null) {
            e.setSpaceId(spaceId);
        }
        e.setPublishUserId(LoginHelper.getUserId());
        e.setPublishTime(new Date());
        demandMapper.updateById(e);
        approveLogService.record(BIZ_SHELF, s.getShelfId(), "发布需求", ApproveActionEnum.SUBMIT, null, "AUDITING", bo.getShelfDesc());
        todoService.createForRole(TsConstants.EndType.ECO, spaceId, "DEMAND_SHELF",
            "需求「" + e.getDemandName() + "」申请发布到需求超市待审核", BIZ_SHELF, s.getShelfId(), e.getDemandNo(),
            ROUTE_SHELF_AUDIT, "ts:shelfAudit:demandApprove", "ts_admin", LoginHelper.getUserId());
        systemFollow(e, "发布到需求超市，等待审核");
        return s.getShelfId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void withdrawPublish(Long demandId) {
        TsDemand e = mustGet(demandId);
        TsDemandShelf s = activeShelf(demandId);
        if (s == null || !"AUDITING".equals(s.getShelfStatus())) {
            throw new ServiceException("仅审核中的发布可撤回");
        }
        if (!Objects.equals(s.getCreateBy(), LoginHelper.getUserId()) && !Objects.equals(e.getPublishUserId(), LoginHelper.getUserId()) && !isAllScope()) {
            throw new ServiceException("仅发布人或管理员可撤回");
        }
        s.setShelfStatus("OFF");
        s.setOffTime(new Date());
        shelfMapper.updateById(s);
        approveLogService.record(BIZ_SHELF, s.getShelfId(), "发布需求", ApproveActionEnum.WITHDRAW, "AUDITING", "OFF", null);
        todoService.cancel(BIZ_SHELF, s.getShelfId());
        systemFollow(e, "撤回需求超市发布");
    }

    // ================================================================== 匹配

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsMatchLogVo match(Long demandId) {
        TsDemand e = mustGet(demandId);
        checkReadable(MapstructUtils.convert(e, TsDemandVo.class));
        if (DemandStatusEnum.DRAFT.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException("草稿需求请先提交后再匹配");
        }
        List<TsMatchResultVo> results = matchSupport.match(e);
        TsMatchLog log = new TsMatchLog();
        log.setDemandId(demandId);
        log.setMatchType("AUTO");
        log.setResultJson(JsonUtils.toJsonString(results));
        log.setResultCount(results.size());
        log.setMatchUserId(LoginHelper.getUserId());
        log.setMatchTime(new Date());
        matchLogMapper.insert(log);
        TsMatchLogVo vo = MapstructUtils.convert(log, TsMatchLogVo.class);
        vo.setResults(results);
        vo.setMatchUserName(LoginHelper.getLoginUser().getNickname());
        return vo;
    }

    @Override
    public List<TsMatchLogVo> matchHistory(Long demandId) {
        List<TsMatchLogVo> list = matchLogMapper.selectVoList(Wrappers.<TsMatchLog>lambdaQuery()
            .eq(TsMatchLog::getDemandId, demandId).orderByDesc(TsMatchLog::getMatchTime).last("limit 20"));
        // 结果 JSON 只在最近一条解析（列表 Vo 不含 resultJson，需回查）
        if (!list.isEmpty()) {
            TsMatchLog last = matchLogMapper.selectById(list.get(0).getLogId());
            list.get(0).setResults(parseResults(last == null ? null : last.getResultJson()));
        }
        list.forEach(l -> {
            if (l.getMatchUserId() != null) {
                l.setMatchUserName(userService.selectNicknameById(l.getMatchUserId()));
            }
        });
        return list;
    }

    // ================================================================== 转线索

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long toClue(TsDemandToClueBo bo) {
        TsDemand e = mustGet(bo.getDemandId());
        if (e.getClueId() != null) {
            throw new ServiceException("该需求已转为线索，请勿重复操作");
        }
        if (!DemandStatusEnum.FOLLOWING.getCode().equals(e.getDemandStatus())) {
            throw new ServiceException("仅跟进中的需求可转为线索，请先认领");
        }
        if (!canFollow(e, activeShelf(e.getDemandId()))) {
            throw new ServiceException("仅认领人、其部门负责人或管理员可转线索");
        }
        String contactName = StringUtils.defaultIfBlank(bo.getContactName(), e.getContactName());
        String contactPhone = StringUtils.defaultIfBlank(bo.getContactPhone(), e.getContactPhone());
        if (StringUtils.isBlank(contactName) || StringUtils.isBlank(contactPhone)) {
            throw new ServiceException("转线索需填写联系人与联系电话");
        }
        Long ownerId = bo.getOwnerUserId() != null ? bo.getOwnerUserId() : (e.getClaimUserId() != null ? e.getClaimUserId() : LoginHelper.getUserId());
        String ownerName = userService.selectNicknameById(ownerId);
        if (StringUtils.isBlank(ownerName)) {
            throw new ServiceException("线索负责人不存在");
        }
        String source = "PARTNER".equals(e.getProposerType()) ? "PARTNER"
            : (DemandSourceEnum.PORTAL.getCode().equals(e.getDemandSource()) ? "WEBSITE" : "OTHER");
        DemandClueSupport.ClueDraft draft = new DemandClueSupport.ClueDraft(
            StringUtils.defaultIfBlank(bo.getClueName(), StringUtils.substring(e.getDemandName(), 0, 60)),
            e.getProposerName(), source,
            "PARTNER".equals(e.getProposerType()) ? e.getProposerId() : null,
            "PARTNER".equals(e.getProposerType()) ? e.getProposerName() : null,
            e.getIndustryCode(), contactName, bo.getContactTitle(), contactPhone,
            StringUtils.defaultIfBlank(bo.getIntention(), StringUtils.substring(e.getDescription(), 0, 1000)),
            bo.getBudget() != null ? bo.getBudget() : (e.getBudgetMax() != null ? e.getBudgetMax() : e.getExpectedValue()),
            bo.getExpectedDealDate() != null ? bo.getExpectedDealDate() : e.getExpectedDate(),
            ownerId, ownerName, e.getClaimDeptId() != null ? e.getClaimDeptId() : LoginHelper.getDeptId(),
            bo.getClueLevel(), e.getDemandId(), LoginHelper.getUserId(), LoginHelper.getDeptId());
        Map.Entry<Long, String> clue = clueSupport.insert(draft);
        e.setClueId(clue.getKey());
        demandMapper.updateById(e);
        systemFollow(e, "转为线索 " + clue.getValue() + "（负责人：" + ownerName + "）");
        return clue.getKey();
    }

    // ================================================================== private · 查询辅助

    private LambdaQueryWrapper<TsDemand> buildWrapper(TsDemandQueryBo bo) {
        LambdaQueryWrapper<TsDemand> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsDemand::getDemandName, kw).or().likeRight(TsDemand::getDemandNo, kw.toUpperCase())
                .or().like(TsDemand::getProposerName, kw).or().like(TsDemand::getTags, kw));
        }
        lqw.eq(bo.getSpaceId() != null, TsDemand::getSpaceId, bo.getSpaceId());
        lqw.in(notEmpty(bo.getIndustryCodes()), TsDemand::getIndustryCode, bo.getIndustryCodes());
        lqw.in(notEmpty(bo.getDemandStatusList()), TsDemand::getDemandStatus, bo.getDemandStatusList());
        lqw.in(notEmpty(bo.getDemandTypes()), TsDemand::getDemandType, bo.getDemandTypes());
        lqw.in(notEmpty(bo.getUrgencyList()), TsDemand::getUrgency, bo.getUrgencyList());
        lqw.in(notEmpty(bo.getDemandSources()), TsDemand::getDemandSource, bo.getDemandSources());
        lqw.eq(StringUtils.isNotBlank(bo.getMarketFlag()), TsDemand::getMarketFlag, bo.getMarketFlag());
        lqw.eq(bo.getOwnerDeptId() != null, TsDemand::getOwnerDeptId, bo.getOwnerDeptId());
        lqw.eq(bo.getClaimUserId() != null, TsDemand::getClaimUserId, bo.getClaimUserId());
        lqw.ge(bo.getCreateTimeFrom() != null, TsDemand::getCreateTime, bo.getCreateTimeFrom());
        lqw.le(bo.getCreateTimeTo() != null, TsDemand::getCreateTime, bo.getCreateTimeTo());
        // F-17：默认排除已转为线索的需求；converted=true 时只看已转化（需求库「已转化」页签）
        if (Boolean.TRUE.equals(bo.getConverted())) {
            lqw.isNotNull(TsDemand::getClueId);
        } else {
            lqw.isNull(TsDemand::getClueId);
        }
        return lqw;
    }

    /**
     * 数据权限：管理员 / 操作员全部（草稿仅本人）；其他：本人录入 or 本人认领 or
     * 【已发布（shelf ON/AUDITING）且非草稿】的 本部门归属 / 本部门认领 / 未分配部门的待认领（C.5）。
     * F-12：未发布需求对非全量范围只允许 create_by = 当前用户（认领人本人保留可见，见 marketPage MINE 页签同一口径）。
     */
    private void applyScope(LambdaQueryWrapper<TsDemand> lqw, TsDemandQueryBo bo) {
        Long uid = LoginHelper.getUserId();
        Long deptId = LoginHelper.getDeptId();
        if (Boolean.TRUE.equals(bo.getMineOnly())) {
            lqw.and(w -> w.eq(TsDemand::getCreateBy, uid).or().eq(TsDemand::getClaimUserId, uid));
            return;
        }
        if (isAllScope()) {
            lqw.and(w -> w.ne(TsDemand::getDemandStatus, DemandStatusEnum.DRAFT.getCode()).or().eq(TsDemand::getCreateBy, uid));
            return;
        }
        lqw.and(w -> w.eq(TsDemand::getCreateBy, uid).or().eq(TsDemand::getClaimUserId, uid)
            .or(x -> x.ne(TsDemand::getDemandStatus, DemandStatusEnum.DRAFT.getCode())
                .exists(PUBLISHED_EXISTS_SQL)
                .and(y -> y.eq(TsDemand::getOwnerDeptId, deptId).or().eq(TsDemand::getClaimDeptId, deptId)
                    .or(z -> z.isNull(TsDemand::getOwnerDeptId).eq(TsDemand::getDemandStatus, DemandStatusEnum.UNCLAIMED.getCode())))));
    }

    private void applyOrder(LambdaQueryWrapper<TsDemand> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.containsKey(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "urgency" -> lqw.orderBy(true, asc, TsDemand::getUrgency);
                case "demandStatus" -> lqw.orderBy(true, asc, TsDemand::getDemandStatus);
                case "lastFollowTime" -> lqw.orderBy(true, asc, TsDemand::getLastFollowTime);
                case "expectedValue" -> lqw.orderBy(true, asc, TsDemand::getExpectedValue);
                case "claimTime" -> lqw.orderBy(true, asc, TsDemand::getClaimTime);
                default -> lqw.orderBy(true, asc, TsDemand::getCreateTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            lqw.orderByDesc(TsDemand::getCreateTime);
        }
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
    }

    private void enrichList(List<TsDemandVo> list) {
        if (list == null || list.isEmpty()) {
            return;
        }
        List<Long> ids = list.stream().map(TsDemandVo::getDemandId).collect(Collectors.toList());
        Map<Long, TsDemandShelf> shelfMap = shelfMapper.selectList(Wrappers.<TsDemandShelf>lambdaQuery()
                .in(TsDemandShelf::getDemandId, ids).orderByDesc(TsDemandShelf::getCreateTime))
            .stream().collect(Collectors.toMap(TsDemandShelf::getDemandId, Function.identity(), (a, b) -> a));
        Map<Long, String> clueNos = clueSupport.clueNoByIds(list.stream().map(TsDemandVo::getClueId).filter(Objects::nonNull).collect(Collectors.toSet()));
        Long uid = LoginHelper.getUserId();
        for (TsDemandVo vo : list) {
            vo.setIndustryName(IndustryEnum.labelOf(vo.getIndustryCode()));
            vo.setContactPhone(MaskUtils.phone(vo.getContactPhone()));
            if (vo.getCreateBy() != null) {
                vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
            }
            TsDemandShelf s = shelfMap.get(vo.getDemandId());
            if (s != null) {
                vo.setShelfId(s.getShelfId());
                vo.setShelfStatus(s.getShelfStatus());
                vo.setShelfAuditStatus(s.getAuditStatus());
                vo.setShelfAuditRemark(s.getAuditRemark());
            }
            vo.setClueNo(vo.getClueId() == null ? null : clueNos.get(vo.getClueId()));
            TsDemand d = MapstructUtils.convert(vo, TsDemand.class);
            boolean unclaimed = DemandStatusEnum.UNCLAIMED.getCode().equals(vo.getDemandStatus());
            boolean following = DemandStatusEnum.FOLLOWING.getCode().equals(vo.getDemandStatus());
            boolean shelfOn = s != null && "ON".equals(s.getShelfStatus());
            vo.setCanEdit(canEdit(d));
            // F-12：仅「已发布且 shelf ON」的待认领需求可认领（与 claim() 服务端校验一致）
            vo.setCanClaim(unclaimed && shelfOn && (isAllScope() || vo.getOwnerDeptId() == null || Objects.equals(vo.getOwnerDeptId(), LoginHelper.getDeptId())));
            vo.setCanRelease(following && (Objects.equals(vo.getClaimUserId(), uid) || isAllScope() || isDeptLeaderOf(vo.getClaimDeptId())));
            vo.setCanFollow(following && canFollow(d, s));
            // F-13：shelf 为 ON / AUDITING 时 canPublish 必为 false（前端仅凭 canPublish 显示「发布到需求超市」）
            vo.setCanPublish(canPublish(d) && !DemandStatusEnum.DRAFT.getCode().equals(vo.getDemandStatus())
                && !DemandStatusEnum.CLOSED.getCode().equals(vo.getDemandStatus())
                && !isPublished(s));
            vo.setCanWithdrawPublish(s != null && "AUDITING".equals(s.getShelfStatus())
                && (Objects.equals(s.getCreateBy(), uid) || Objects.equals(vo.getPublishUserId(), uid) || isAllScope()));
            vo.setCanClose(!DemandStatusEnum.CLOSED.getCode().equals(vo.getDemandStatus()) && canClose(d));
            vo.setCanToClue(following && vo.getClueId() == null && canFollow(d, s));
        }
    }

    private static List<TsMatchResultVo> parseResults(String json) {
        if (StringUtils.isBlank(json)) {
            return List.of();
        }
        try {
            List<TsMatchResultVo> l = JsonUtils.parseArray(json, TsMatchResultVo.class);
            return l == null ? List.of() : l;
        } catch (Exception ex) {
            return List.of();
        }
    }

    // ================================================================== private · 权限

    private boolean isAllScope() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(ALL_SCOPE_ROLES::contains);
    }

    private boolean isDeptLeaderOf(Long deptId) {
        if (deptId == null) {
            return false;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(LEADER_ROLES::contains) && Objects.equals(deptId, LoginHelper.getDeptId());
    }

    private boolean canEdit(TsDemand e) {
        if (DemandStatusEnum.CLOSED.getCode().equals(e.getDemandStatus())) {
            return false;
        }
        Long uid = LoginHelper.getUserId();
        return isAllScope() || Objects.equals(e.getCreateBy(), uid) || Objects.equals(e.getClaimUserId(), uid);
    }

    /** F-12 已发布口径：最新上架记录 shelf_status ∈ (ON, AUDITING) */
    private static boolean isPublished(TsDemandShelf s) {
        return s != null && ("ON".equals(s.getShelfStatus()) || "AUDITING".equals(s.getShelfStatus()));
    }

    /**
     * 可跟进：管理员 / 运营始终可；已发布 → 认领人本人或其部门负责人；未发布（F-12）→ 仅创建人。
     * @param s 该需求最新上架记录（可空）；列表场景由 enrichList 批量取得，单条场景用 activeShelf()
     */
    private boolean canFollow(TsDemand e, TsDemandShelf s) {
        if (isAllScope()) {
            return true;
        }
        Long uid = LoginHelper.getUserId();
        if (!isPublished(s)) {
            return Objects.equals(e.getCreateBy(), uid);
        }
        return Objects.equals(e.getClaimUserId(), uid) || isDeptLeaderOf(e.getClaimDeptId());
    }

    private boolean canPublish(TsDemand e) {
        Long uid = LoginHelper.getUserId();
        return isAllScope() || Objects.equals(e.getCreateBy(), uid) || Objects.equals(e.getClaimUserId(), uid);
    }

    private boolean canClose(TsDemand e) {
        Long uid = LoginHelper.getUserId();
        return isAllScope() || Objects.equals(e.getCreateBy(), uid) || Objects.equals(e.getClaimUserId(), uid)
            || isDeptLeaderOf(e.getOwnerDeptId()) || isDeptLeaderOf(e.getClaimDeptId());
    }

    private void checkReadable(TsDemandVo vo) {
        if (isAllScope()) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        Long deptId = LoginHelper.getDeptId();
        boolean mine = Objects.equals(vo.getCreateBy(), uid) || Objects.equals(vo.getClaimUserId(), uid);
        if (mine) {
            return;
        }
        // F-12：非本人只能查看「已发布」的本部门归属 / 本部门认领 / 未分配部门待认领需求（与 applyScope 同一口径）
        boolean dept = !DemandStatusEnum.DRAFT.getCode().equals(vo.getDemandStatus())
            && isPublished(activeShelf(vo.getDemandId()))
            && (Objects.equals(vo.getOwnerDeptId(), deptId) || Objects.equals(vo.getClaimDeptId(), deptId)
                || (vo.getOwnerDeptId() == null && DemandStatusEnum.UNCLAIMED.getCode().equals(vo.getDemandStatus())));
        if (!dept) {
            throw new ServiceException("无权查看该需求");
        }
    }

    // ================================================================== private · 写辅助

    private TsDemand mustGet(Long demandId) {
        TsDemand e = demandId == null ? null : demandMapper.selectById(demandId);
        if (e == null) {
            throw new ServiceException("需求不存在");
        }
        return e;
    }

    private void validate(TsDemandBo bo) {
        if (!IndustryEnum.isValid(bo.getIndustryCode())) {
            throw new ServiceException("所属行业不合法");
        }
        if (!DemandTypeEnum.isValid(bo.getDemandType())) {
            throw new ServiceException("需求类型不合法");
        }
        if (StringUtils.isNotBlank(bo.getUrgency()) && !UrgencyEnum.isValid(bo.getUrgency())) {
            throw new ServiceException("紧急程度不合法");
        }
        if (bo.getBudgetMin() != null && bo.getBudgetMax() != null && bo.getBudgetMin().compareTo(bo.getBudgetMax()) > 0) {
            throw new ServiceException("预算下限不能大于上限");
        }
        if (StringUtils.isNotBlank(bo.getProposerType()) && !Set.of("PARTNER", "CUSTOMER").contains(bo.getProposerType())) {
            throw new ServiceException("提出方类型不合法");
        }
    }

    private void fillOwnerDept(TsDemand e, Long deptId) {
        Long id = deptId != null ? deptId : (LoginHelper.isLogin() ? LoginHelper.getDeptId() : null);
        e.setOwnerDeptId(id);
        e.setOwnerDeptName(id == null ? null : deptService.selectDeptNameByIds(String.valueOf(id)));
    }

    private void saveAttachments(Long demandId, List<Long> ossIds) {
        if (ossIds != null) {
            attachmentService.replace(TsConstants.AttachBiz.DEMAND, demandId, ATTACH_FIELD, ossIds);
        }
    }

    private TsDemandFollow newFollow(Long demandId, String type, String content) {
        TsDemandFollow f = new TsDemandFollow();
        f.setDemandId(demandId);
        f.setFollowType(type);
        f.setContent(StringUtils.substring(content, 0, 1000));
        f.setFollowUserId(LoginHelper.isLogin() ? LoginHelper.getUserId() : null);
        f.setFollowUserName(LoginHelper.isLogin() ? LoginHelper.getLoginUser().getNickname() : "系统");
        f.setFollowTime(new Date());
        f.setCreateTime(new Date());
        return f;
    }

    /** 系统轨迹（SYSTEM），不计入人工跟进次数 */
    private void systemFollow(TsDemand e, String content) {
        followMapper.insert(newFollow(e.getDemandId(), FollowTypeEnum.SYSTEM.getCode(), content));
    }

    private void bumpFollow(TsDemand e) {
        demandMapper.update(null, Wrappers.<TsDemand>lambdaUpdate().eq(TsDemand::getDemandId, e.getDemandId())
            .setSql("follow_count = follow_count + 1").set(TsDemand::getLastFollowTime, new Date()));
    }

    /** 待认领 → 生成部门待办（部门负责人 + 客户经理角色可见，端=ECO，按需求归属空间） */
    private void notifyDeptUnclaimed(TsDemand e) {
        todoService.createForRole(TsConstants.EndType.ECO, e.getSpaceId(), "DEMAND_CLAIM",
            "需求「" + e.getDemandName() + "」待认领（" + StringUtils.defaultIfBlank(e.getOwnerDeptName(), "未分配部门") + "）",
            BIZ_DEMAND, e.getDemandId(), e.getDemandNo(), ROUTE_MARKET, "ts:demandMarket:claim", "ts_account_manager",
            LoginHelper.isLogin() ? LoginHelper.getUserId() : null);
        todoService.createForRole(TsConstants.EndType.ECO, e.getSpaceId(), "DEMAND_CLAIM",
            "需求「" + e.getDemandName() + "」待认领（" + StringUtils.defaultIfBlank(e.getOwnerDeptName(), "未分配部门") + "）",
            BIZ_DEMAND, e.getDemandId(), e.getDemandNo(), ROUTE_MARKET, "ts:demandMarket:claim", "ts_dept_leader",
            LoginHelper.isLogin() ? LoginHelper.getUserId() : null);
    }

    private TsDemandShelf activeShelf(Long demandId) {
        return shelfMapper.selectOne(Wrappers.<TsDemandShelf>lambdaQuery().eq(TsDemandShelf::getDemandId, demandId)
            .orderByDesc(TsDemandShelf::getCreateTime).last("limit 1"));
    }

    private static boolean notEmpty(Collection<?> c) {
        return c != null && !c.isEmpty();
    }
}
