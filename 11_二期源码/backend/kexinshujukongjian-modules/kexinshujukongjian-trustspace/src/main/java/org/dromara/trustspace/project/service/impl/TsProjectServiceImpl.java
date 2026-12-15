package org.dromara.trustspace.project.service.impl;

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
import org.dromara.trustspace.clue.support.CrmScope;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.domain.AttachmentVo;
import org.dromara.trustspace.common.service.AttachmentService;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.message.enums.MsgTypeEnum;
import org.dromara.trustspace.message.service.ITsMessageService;
import org.dromara.trustspace.opportunity.domain.TsOpportunity;
import org.dromara.trustspace.opportunity.mapper.TsOpportunityMapper;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.dromara.trustspace.project.domain.*;
import org.dromara.trustspace.project.domain.bo.*;
import org.dromara.trustspace.project.domain.vo.*;
import org.dromara.trustspace.project.mapper.*;
import org.dromara.trustspace.project.service.ITsProjectService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.IsoFields;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 项目服务实现（P14）：赢单自动建项目 / 手动新建 / 里程碑 / 周报 upsert / 纪要 / 交付物版本 / 风险 / 验收 / 结项 / 终止 / 超期任务
 * <p>
 * 状态机：PENDING →(建计划/周报) IN_PROGRESS →(01:00 超期) DELAYED →(验收 PASS) DELIVERED →(结项 PASS) CLOSED；任意非只读态 → TERMINATED。
 * 只读态 CLOSED / TERMINATED 拒绝一切写接口。acceptance_status：PENDING 待验收确认 / PASS / REJECT / CLOSING 待结项确认 / CLOSED。
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsProjectServiceImpl implements ITsProjectService {

    /** 导出守卫（统一规则，台账 W5-R4-6）：超过上限不截断，直接提示缩小筛选范围 */
    private static final int EXPORT_MAX_ROWS = 5000;
    private static final String EXPORT_LIMIT_MSG = "导出结果超过 5000 行，请缩小筛选范围";

    public static final String ST_PENDING = "PENDING";
    public static final String ST_IN_PROGRESS = "IN_PROGRESS";
    public static final String ST_DELAYED = "DELAYED";
    public static final String ST_DELIVERED = "DELIVERED";
    public static final String ST_CLOSED = "CLOSED";
    public static final String ST_TERMINATED = "TERMINATED";
    public static final String ACC_PENDING = "PENDING";
    public static final String ACC_PASS = "PASS";
    public static final String ACC_REJECT = "REJECT";
    public static final String ACC_CLOSING = "CLOSING";
    public static final String ACC_CLOSED = "CLOSED";
    private static final String TYPE_ACCEPT = "ACCEPT";
    private static final String TYPE_CLOSE = "CLOSE";
    private static final Set<String> READONLY = Set.of(ST_CLOSED, ST_TERMINATED);
    private static final Set<String> DELIVERABLE_TYPES = Set.of("DELIVERABLE", "ACCEPTANCE", "CLOSE");
    private static final Set<String> ORDER_WHITELIST = Set.of("planEndDate", "progress", "projectStatus", "signAmount", "createTime");
    private static final int MAX_MILESTONES = 10;
    private static final int MAX_MEMBERS = 20;
    private static final int DEFAULT_PLAN_DAYS = 90;
    private static final String BIZ = TsConstants.TodoBiz.PROJECT;
    private static final String ATTACH_FIELD = "deliverable";
    private static final String ROUTE_PROJECT = "/eco-admin/crm/project";
    private static final String ROUTE_ACCEPT = "/eco-admin/crm/acceptance";

    private final TsProjectMapper projectMapper;
    private final TsProjectMemberMapper memberMapper;
    private final TsProjectMilestoneMapper milestoneMapper;
    private final TsProjectWeeklyMapper weeklyMapper;
    private final TsProjectDeliverableMapper deliverableMapper;
    private final TsProjectMinutesMapper minutesMapper;
    private final TsProjectAcceptanceMapper acceptanceMapper;
    private final TsOpportunityMapper oppMapper;
    private final BizNoService bizNoService;
    private final TodoService todoService;
    private final AttachmentService attachmentService;
    private final ITsMessageService messageService;
    private final Phase1OrderGateway orderGateway;
    private final UserService userService;
    private final DeptService deptService;
    private final ISysUserService sysUserService;
    private final JdbcTemplate jdbcTemplate;

    // ================================================================== 创建

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsProject createFromOpportunity(TsOpportunity opp, Date planStartDate, Date planEndDate, String deliveryContent) {
        TsProject exists = getByOpportunityId(opp.getOpportunityId());
        if (exists != null) {
            return exists;
        }
        Date start = planStartDate != null ? planStartDate : (opp.getSignDate() != null ? opp.getSignDate() : new Date());
        Date end = planEndDate != null ? planEndDate : plusDays(start, DEFAULT_PLAN_DAYS);
        TsProject p = newProject(StringUtils.substring(opp.getOpportunityName(), 0, 60), opp.getOpportunityId(), opp.getOrderId(), opp.getOrderNo(),
            opp.getCustomerName(), opp.getSignAmount(), opp.getOwnerUserId(), opp.getOwnerName(), opp.getOwnerDeptId(), start, end,
            StringUtils.isNotBlank(deliveryContent) ? deliveryContent : "按订单「" + opp.getOrderNo() + "」约定交付：" + opp.getOpportunityName());
        projectMapper.insert(p);
        addMember(p.getProjectId(), p.getOwnerUserId(), p.getOwnerName(), "项目经理");
        todoService.createForUser(TsConstants.EndType.ECO, null, "PROJECT_START",
            "项目「" + p.getProjectName() + "」已自动生成，请制定交付计划", BIZ, p.getProjectId(), p.getProjectNo(),
            ROUTE_PROJECT, "ts:project:plan", p.getOwnerUserId(), LoginHelper.getUserId());
        return p;
    }

    @Override
    public TsProject getByOpportunityId(Long opportunityId) {
        return projectMapper.selectOne(Wrappers.<TsProject>lambdaQuery().eq(TsProject::getOpportunityId, opportunityId).last("limit 1"));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsProjectBo bo) {
        validatePlan(bo.getPlanStartDate(), bo.getPlanEndDate());
        P1OrderDTO order = orderGateway.getByNo(bo.getOrderNo().trim());
        if (order == null) {
            throw new ServiceException("一期订单不存在：" + bo.getOrderNo());
        }
        if (projectMapper.exists(Wrappers.<TsProject>lambdaQuery().eq(TsProject::getOrderNo, order.getOrderNo()).notIn(TsProject::getProjectStatus, ST_TERMINATED))) {
            throw new ServiceException("该订单已关联项目");
        }
        if (bo.getOpportunityId() != null && getByOpportunityId(bo.getOpportunityId()) != null) {
            throw new ServiceException("该商机已生成项目");
        }
        SysUserVo owner = requireUser(bo.getOwnerUserId() != null ? bo.getOwnerUserId() : LoginHelper.getUserId());
        TsProject p = newProject(bo.getProjectName(), bo.getOpportunityId(), order.getOrderId(), order.getOrderNo(), bo.getCustomerName(),
            bo.getSignAmount() != null ? bo.getSignAmount() : order.getAmount(), owner.getUserId(), owner.getNickName(), owner.getDeptId(),
            bo.getPlanStartDate(), bo.getPlanEndDate(), bo.getDeliveryContent());
        projectMapper.insert(p);
        replaceMembers(p, bo.getMemberUserIds());
        return p.getProjectId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsProjectBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        validatePlan(bo.getPlanStartDate(), bo.getPlanEndDate());
        p.setProjectName(bo.getProjectName());
        p.setCustomerName(bo.getCustomerName());
        p.setPlanStartDate(bo.getPlanStartDate());
        p.setPlanEndDate(bo.getPlanEndDate());
        p.setDeliveryContent(bo.getDeliveryContent());
        if (bo.getSignAmount() != null) {
            p.setSignAmount(bo.getSignAmount());
        }
        if (bo.getOwnerUserId() != null && !Objects.equals(bo.getOwnerUserId(), p.getOwnerUserId())) {
            if (!CrmScope.isLeaderOrAbove()) {
                throw new ServiceException("仅管理员或部门负责人可变更项目负责人");
            }
            SysUserVo owner = requireUser(bo.getOwnerUserId());
            p.setOwnerUserId(owner.getUserId());
            p.setOwnerName(owner.getNickName());
            p.setOwnerDeptId(owner.getDeptId());
        }
        // 延期项目若计划结束被调整到今天之后，恢复为进行中
        if (ST_DELAYED.equals(p.getProjectStatus()) && !p.getPlanEndDate().before(todayDate())) {
            p.setProjectStatus(ST_IN_PROGRESS);
        }
        projectMapper.updateById(p);
        if (bo.getMemberUserIds() != null) {
            replaceMembers(p, bo.getMemberUserIds());
        }
    }

    // ================================================================== 查询

    @Override
    public TableDataInfo<TsProjectVo> page(TsProjectQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsProject> lqw = buildWrapper(bo);
        applyOrder(lqw, pageQuery);
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        Page<TsProjectVo> page = projectMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(this::enrich);
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsProjectVo> listForExport(TsProjectQueryBo bo) {
        if (projectMapper.selectCount(buildWrapper(bo)) > EXPORT_MAX_ROWS) {
            throw new ServiceException(EXPORT_LIMIT_MSG);
        }
        List<TsProjectVo> list = projectMapper.selectVoList(buildWrapper(bo).orderByDesc(TsProject::getCreateTime).last("limit " + EXPORT_MAX_ROWS));
        list.forEach(this::enrich);
        return list;
    }

    @Override
    public TsProjectVo getById(Long projectId) {
        TsProjectVo vo = projectMapper.selectVoById(projectId);
        if (vo == null) {
            throw new ServiceException("项目不存在");
        }
        if (!canSee(vo.getOwnerUserId(), vo.getOwnerDeptId(), vo.getCreateBy(), projectId)) {
            throw new ServiceException("无权查看该项目");
        }
        enrich(vo);
        if (vo.getOpportunityId() != null) {
            TsOpportunity opp = oppMapper.selectById(vo.getOpportunityId());
            vo.setOpportunityNo(opp == null ? null : opp.getOpportunityNo());
        }
        vo.setMembers(memberMapper.selectVoList(Wrappers.<TsProjectMember>lambdaQuery().eq(TsProjectMember::getProjectId, projectId).orderByAsc(TsProjectMember::getId)));
        Date today = todayDate();
        List<TsProjectMilestoneVo> ms = milestoneMapper.selectVoList(Wrappers.<TsProjectMilestone>lambdaQuery().eq(TsProjectMilestone::getProjectId, projectId)
            .orderByAsc(TsProjectMilestone::getSortNo).orderByAsc(TsProjectMilestone::getPlanDate));
        ms.forEach(m -> m.setOverdue(!TsConstants.YES.equals(m.getDoneFlag()) && m.getPlanDate() != null && m.getPlanDate().before(today)));
        vo.setMilestones(ms);
        vo.setWeeklies(weeklyMapper.selectVoList(Wrappers.<TsProjectWeekly>lambdaQuery().eq(TsProjectWeekly::getProjectId, projectId).orderByDesc(TsProjectWeekly::getYearWeek)));
        vo.setDeliverables(listDeliverables(projectId));
        vo.setMinutes(minutesMapper.selectVoList(Wrappers.<TsProjectMinutes>lambdaQuery().eq(TsProjectMinutes::getProjectId, projectId).orderByDesc(TsProjectMinutes::getMeetingTime)));
        List<TsProjectAcceptanceVo> acc = acceptanceMapper.selectVoList(Wrappers.<TsProjectAcceptance>lambdaQuery().eq(TsProjectAcceptance::getProjectId, projectId).orderByDesc(TsProjectAcceptance::getInitiateTime));
        acc.forEach(a -> {
            a.setInitiateUserName(nick(a.getInitiateUserId()));
            a.setConfirmUserName(nick(a.getConfirmUserId()));
        });
        vo.setAcceptances(acc);
        vo.setCurrentYearWeek(yearWeek(LocalDate.now()));
        return vo;
    }

    // ================================================================== 里程碑

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long saveMilestone(TsProjectMilestoneBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        TsProjectMilestone m;
        if (bo.getMilestoneId() == null) {
            long cnt = milestoneMapper.selectCount(Wrappers.<TsProjectMilestone>lambdaQuery().eq(TsProjectMilestone::getProjectId, p.getProjectId()));
            if (cnt >= MAX_MILESTONES) {
                throw new ServiceException("里程碑不超过 " + MAX_MILESTONES + " 个");
            }
            m = new TsProjectMilestone();
            m.setProjectId(p.getProjectId());
            m.setDoneFlag(TsConstants.NO);
            m.setSortNo(bo.getSortNo() != null ? bo.getSortNo() : (int) cnt + 1);
        } else {
            m = milestoneMapper.selectById(bo.getMilestoneId());
            if (m == null || !Objects.equals(m.getProjectId(), p.getProjectId())) {
                throw new ServiceException("里程碑不存在");
            }
            if (bo.getSortNo() != null) {
                m.setSortNo(bo.getSortNo());
            }
        }
        m.setMilestoneName(bo.getMilestoneName());
        m.setPlanDate(bo.getPlanDate());
        if (bo.getOwnerUserId() != null) {
            m.setOwnerUserId(bo.getOwnerUserId());
            m.setOwnerName(nick(bo.getOwnerUserId()));
        }
        if (StringUtils.isNotBlank(bo.getDoneFlag())) {
            boolean done = TsConstants.YES.equals(bo.getDoneFlag());
            m.setDoneFlag(done ? TsConstants.YES : TsConstants.NO);
            m.setDoneDate(done ? todayDate() : null);
        }
        if (m.getMilestoneId() == null) {
            milestoneMapper.insert(m);
        } else {
            milestoneMapper.updateById(m);
        }
        refreshMilestoneStats(p);
        startIfPending(p);
        projectMapper.updateById(p);
        return m.getMilestoneId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void removeMilestone(Long projectId, Long milestoneId) {
        TsProject p = requireWritable(projectId);
        TsProjectMilestone m = milestoneMapper.selectById(milestoneId);
        if (m == null || !Objects.equals(m.getProjectId(), projectId)) {
            throw new ServiceException("里程碑不存在");
        }
        milestoneMapper.deleteById(milestoneId);
        refreshMilestoneStats(p);
        projectMapper.updateById(p);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void sortMilestones(Long projectId, List<Long> milestoneIds) {
        requireWritable(projectId);
        if (milestoneIds == null || milestoneIds.isEmpty()) {
            throw new ServiceException("排序列表不能为空");
        }
        int i = 1;
        for (Long id : milestoneIds) {
            TsProjectMilestone m = milestoneMapper.selectById(id);
            if (m == null || !Objects.equals(m.getProjectId(), projectId)) {
                throw new ServiceException("里程碑 " + id + " 不属于该项目");
            }
            m.setSortNo(i++);
            milestoneMapper.updateById(m);
        }
    }

    // ================================================================== 周报 / 纪要 / 交付物 / 风险

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long saveWeekly(TsProjectWeeklyBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        String yw = StringUtils.isNotBlank(bo.getYearWeek()) ? bo.getYearWeek() : yearWeek(LocalDate.now());
        TsProjectWeekly w = weeklyMapper.selectOne(Wrappers.<TsProjectWeekly>lambdaQuery()
            .eq(TsProjectWeekly::getProjectId, p.getProjectId()).eq(TsProjectWeekly::getYearWeek, yw).last("limit 1"));
        boolean isNew = w == null;
        if (isNew) {
            w = new TsProjectWeekly();
            w.setProjectId(p.getProjectId());
            w.setYearWeek(yw);
        }
        w.setProgress(bo.getProgress());
        w.setDoneContent(bo.getDoneContent());
        w.setNextPlan(bo.getNextPlan());
        w.setRiskIssue(bo.getRiskIssue());
        w.setReportUserId(LoginHelper.getUserId());
        w.setReportUserName(LoginHelper.getLoginUser().getNickname());
        w.setReportTime(new Date());
        if (isNew) {
            weeklyMapper.insert(w);
        } else {
            weeklyMapper.updateById(w);
        }
        // 最新一周的进度同步到项目
        TsProjectWeekly latest = weeklyMapper.selectOne(Wrappers.<TsProjectWeekly>lambdaQuery()
            .eq(TsProjectWeekly::getProjectId, p.getProjectId()).orderByDesc(TsProjectWeekly::getYearWeek).last("limit 1"));
        if (latest != null) {
            p.setProgress(latest.getProgress());
        }
        startIfPending(p);
        projectMapper.updateById(p);
        return w.getWeeklyId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long addMinutes(TsProjectMinutesBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        TsProjectMinutes m = new TsProjectMinutes();
        m.setProjectId(p.getProjectId());
        m.setTitle(bo.getTitle());
        m.setContent(bo.getContent());
        m.setAttendees(bo.getAttendees());
        m.setMeetingTime(bo.getMeetingTime());
        m.setRecordUserId(LoginHelper.getUserId());
        m.setRecordUserName(LoginHelper.getLoginUser().getNickname());
        m.setCreateTime(new Date());
        minutesMapper.insert(m);
        return m.getMinutesId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long addDeliverable(TsProjectDeliverableBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        String type = StringUtils.blankToDefault(bo.getDeliverableType(), "DELIVERABLE");
        if (!DELIVERABLE_TYPES.contains(type)) {
            throw new ServiceException("交付物类型不合法");
        }
        TsProjectDeliverable d = new TsProjectDeliverable();
        d.setProjectId(p.getProjectId());
        d.setDeliverableType(type);
        d.setTitle(bo.getTitle());
        d.setOssId(bo.getOssId());
        d.setDescription(bo.getDescription());
        d.setUploadUserId(LoginHelper.getUserId());
        d.setUploadTime(new Date());
        deliverableMapper.insert(d);
        if (bo.getOssId() != null) {
            attachmentService.replace(TsConstants.AttachBiz.PROJECT, d.getDeliverableId(), ATTACH_FIELD, List.of(bo.getOssId()));
        }
        return d.getDeliverableId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void removeDeliverable(Long projectId, Long deliverableId) {
        requireWritable(projectId);
        TsProjectDeliverable d = deliverableMapper.selectById(deliverableId);
        if (d == null || !Objects.equals(d.getProjectId(), projectId)) {
            throw new ServiceException("交付物不存在");
        }
        deliverableMapper.deleteById(deliverableId);
        attachmentService.removeByBiz(TsConstants.AttachBiz.PROJECT, deliverableId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void risk(TsProjectRiskBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        if (Boolean.TRUE.equals(bo.getFlag()) && StringUtils.isBlank(bo.getRiskDesc())) {
            throw new ServiceException("标记风险时须填写风险说明");
        }
        p.setRiskFlag(Boolean.TRUE.equals(bo.getFlag()) ? TsConstants.YES : TsConstants.NO);
        p.setRiskDesc(Boolean.TRUE.equals(bo.getFlag()) ? bo.getRiskDesc() : null);
        projectMapper.updateById(p);
    }

    // ================================================================== 验收 / 结项 / 终止

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long initiateAcceptance(TsProjectAcceptBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        if (!ST_IN_PROGRESS.equals(p.getProjectStatus()) && !ST_DELAYED.equals(p.getProjectStatus())) {
            throw new ServiceException("仅进行中 / 已延期的项目可发起验收");
        }
        if (ACC_PENDING.equals(p.getAcceptanceStatus())) {
            throw new ServiceException("已有待确认的验收申请");
        }
        Long id = insertAcceptance(p, TYPE_ACCEPT, bo);
        p.setAcceptanceStatus(ACC_PENDING);
        projectMapper.updateById(p);
        notifyLeader(p, "项目「" + p.getProjectName() + "」申请验收，请确认", "PROJECT_ACCEPT", id, "ts:projectClose:confirm");
        return id;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void confirmAcceptance(TsProjectAcceptBo bo) {
        TsProject p = requireConfirmable(bo.getProjectId(), ACC_PENDING, "验收");
        boolean pass = resolveResult(bo);
        TsProjectAcceptance a = requirePendingRecord(p.getProjectId(), TYPE_ACCEPT);
        confirmRecord(a, pass, bo.getOpinion());
        if (pass) {
            p.setProjectStatus(ST_DELIVERED);
            p.setAcceptanceStatus(ACC_PASS);
            p.setProgress(100);
            p.setActualEndDate(todayDate());
        } else {
            p.setProjectStatus(p.getPlanEndDate().before(todayDate()) ? ST_DELAYED : ST_IN_PROGRESS);
            p.setAcceptanceStatus(ACC_REJECT);
        }
        projectMapper.updateById(p);
        todoService.done(BIZ, p.getProjectId());
        messageService.sendToUsers(MsgTypeEnum.AUDIT_RESULT.getCode(), null,
            "项目「" + p.getProjectName() + "」验收" + (pass ? "通过" : "未通过"),
            StringUtils.blankToDefault(bo.getOpinion(), pass ? "验收通过，可发起结项" : "请按意见整改后重新发起验收"),
            BIZ, p.getProjectId(), ROUTE_PROJECT + "?projectId=" + p.getProjectId(), List.of(p.getOwnerUserId()));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long initiateClose(TsProjectAcceptBo bo) {
        TsProject p = requireWritable(bo.getProjectId());
        if (!ST_DELIVERED.equals(p.getProjectStatus())) {
            throw new ServiceException("仅已交付（验收通过）的项目可发起结项");
        }
        if (ACC_CLOSING.equals(p.getAcceptanceStatus())) {
            throw new ServiceException("已有待确认的结项申请");
        }
        Long id = insertAcceptance(p, TYPE_CLOSE, bo);
        p.setAcceptanceStatus(ACC_CLOSING);
        p.setCloseDesc(bo.getOpinion());
        projectMapper.updateById(p);
        notifyLeader(p, "项目「" + p.getProjectName() + "」申请结项，请确认", "PROJECT_CLOSE", id, "ts:projectClose:confirm");
        return id;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void confirmClose(TsProjectAcceptBo bo) {
        TsProject p = requireConfirmable(bo.getProjectId(), ACC_CLOSING, "结项");
        boolean pass = resolveResult(bo);
        TsProjectAcceptance a = requirePendingRecord(p.getProjectId(), TYPE_CLOSE);
        confirmRecord(a, pass, bo.getOpinion());
        if (pass) {
            p.setProjectStatus(ST_CLOSED);
            p.setAcceptanceStatus(ACC_CLOSED);
            p.setCloseTime(new Date());
            if (p.getActualEndDate() == null) {
                p.setActualEndDate(todayDate());
            }
        } else {
            p.setAcceptanceStatus(ACC_PASS);
        }
        projectMapper.updateById(p);
        todoService.done(BIZ, p.getProjectId());
        messageService.sendToUsers(MsgTypeEnum.AUDIT_RESULT.getCode(), null,
            "项目「" + p.getProjectName() + "」" + (pass ? "已结项" : "结项未通过"),
            StringUtils.blankToDefault(bo.getOpinion(), pass ? "项目已结项归档，转为只读" : "请补充结项材料后重新发起"),
            BIZ, p.getProjectId(), ROUTE_PROJECT + "?projectId=" + p.getProjectId(), List.of(p.getOwnerUserId()));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void terminate(TsProjectTerminateBo bo) {
        if (!CrmScope.isLeaderOrAbove()) {
            throw new ServiceException("仅管理员或部门负责人可终止项目");
        }
        TsProject p = requireWritable(bo.getProjectId());
        p.setProjectStatus(ST_TERMINATED);
        p.setCloseDesc("【终止】" + bo.getReason());
        p.setCloseTime(new Date());
        projectMapper.updateById(p);
        todoService.cancel(BIZ, p.getProjectId());
        messageService.sendToUsers(MsgTypeEnum.PLATFORM.getCode(), null, "项目「" + p.getProjectName() + "」已终止", bo.getReason(),
            BIZ, p.getProjectId(), ROUTE_PROJECT + "?projectId=" + p.getProjectId(), List.of(p.getOwnerUserId()));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int markOverdue() {
        return overdueScan().getMarked();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsProjectOverdueScanVo overdueScan() {
        TsProjectOverdueScanVo vo = new TsProjectOverdueScanVo();
        // 口径（W5.md 7.1）：DELAYED = plan_end_date < today 且 project_status ∈ {PENDING, IN_PROGRESS}；终态与已 DELAYED 的不重复处理
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
            "select project_id, project_no, project_name, owner_user_id from ts_project where del_flag = '0' and plan_end_date < current_date"
                + " and project_status in ('PENDING','IN_PROGRESS') order by project_id");
        vo.setScanned(rows.size());
        if (rows.isEmpty()) {
            return vo;
        }
        List<Long> ids = rows.stream().map(r -> ((Number) r.get("project_id")).longValue()).toList();
        int n = jdbcTemplate.update(
            "update ts_project set project_status = 'DELAYED', update_time = now() where del_flag = '0' and plan_end_date < current_date"
                + " and project_status in ('PENDING','IN_PROGRESS') and project_id = any(?)", (Object) ids.toArray(new Long[0]));
        vo.setMarked(n);
        // 幂等：仅对本次真正翻转为 DELAYED 的项目发一次提醒；第二次触发时上面查询为空，不会重复发消息
        int notified = 0;
        for (Map<String, Object> r : rows) {
            vo.getMarkedProjectNos().add(String.valueOf(r.get("project_no")));
            Object owner = r.get("owner_user_id");
            if (owner == null) {
                continue;
            }
            Long pid = ((Number) r.get("project_id")).longValue();
            messageService.sendToUsers(MsgTypeEnum.TASK_REMIND.getCode(), null,
                "项目「" + r.get("project_name") + "」已超期", "项目编号 " + r.get("project_no") + " 计划结束日期已过，状态置为“延期”，请及时处理",
                BIZ, pid, ROUTE_PROJECT + "?projectId=" + pid, List.of(((Number) owner).longValue()));
            notified++;
        }
        vo.setNotified(notified);
        return vo;
    }

    // ================================================================== private · 查询

    private LambdaQueryWrapper<TsProject> buildWrapper(TsProjectQueryBo bo) {
        LambdaQueryWrapper<TsProject> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsProject::getProjectName, kw).or().like(TsProject::getCustomerName, kw)
                .or().likeRight(TsProject::getProjectNo, kw).or().likeRight(TsProject::getOrderNo, kw));
        }
        lqw.in(bo.getStatusList() != null && !bo.getStatusList().isEmpty(), TsProject::getProjectStatus, bo.getStatusList());
        lqw.eq(bo.getOwnerUserId() != null, TsProject::getOwnerUserId, bo.getOwnerUserId());
        lqw.ge(bo.getPlanEndFrom() != null, TsProject::getPlanEndDate, bo.getPlanEndFrom());
        lqw.le(bo.getPlanEndTo() != null, TsProject::getPlanEndDate, bo.getPlanEndTo());
        lqw.eq(Boolean.TRUE.equals(bo.getRiskOnly()), TsProject::getRiskFlag, TsConstants.YES);
        Long uid = LoginHelper.getUserId();
        if ("MINE".equals(bo.getQuick())) {
            lqw.eq(TsProject::getOwnerUserId, uid);
        } else if ("DEPT".equals(bo.getQuick()) && LoginHelper.getDeptId() != null) {
            lqw.eq(TsProject::getOwnerDeptId, LoginHelper.getDeptId());
        } else if ("OVERDUE".equals(bo.getQuick())) {
            lqw.lt(TsProject::getPlanEndDate, todayDate()).notIn(TsProject::getProjectStatus, READONLY);
        } else if ("ACCEPTING".equals(bo.getQuick())) {
            lqw.in(TsProject::getAcceptanceStatus, ACC_PENDING, ACC_CLOSING);
        }
        applyScope(lqw);
        return lqw;
    }

    private void applyScope(LambdaQueryWrapper<TsProject> lqw) {
        CrmScope.Level lv = CrmScope.level();
        if (lv == CrmScope.Level.ALL) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        Long deptId = LoginHelper.getDeptId();
        List<Long> memberOf = memberProjectIds(uid);
        lqw.and(w -> {
            w.eq(TsProject::getOwnerUserId, uid).or().eq(TsProject::getCreateBy, uid);
            if (!memberOf.isEmpty()) {
                w.or().in(TsProject::getProjectId, memberOf);
            }
            if (lv == CrmScope.Level.DEPT && deptId != null) {
                w.or().eq(TsProject::getOwnerDeptId, deptId);
            }
        });
    }

    private List<Long> memberProjectIds(Long uid) {
        return memberMapper.selectList(Wrappers.<TsProjectMember>lambdaQuery().select(TsProjectMember::getProjectId).eq(TsProjectMember::getUserId, uid))
            .stream().map(TsProjectMember::getProjectId).distinct().collect(Collectors.toList());
    }

    private void applyOrder(LambdaQueryWrapper<TsProject> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.contains(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "planEndDate" -> lqw.orderBy(true, asc, TsProject::getPlanEndDate);
                case "progress" -> lqw.orderBy(true, asc, TsProject::getProgress);
                case "projectStatus" -> lqw.orderBy(true, asc, TsProject::getProjectStatus);
                case "signAmount" -> lqw.orderBy(true, asc, TsProject::getSignAmount);
                default -> lqw.orderBy(true, asc, TsProject::getCreateTime);
            }
        } else {
            lqw.orderByDesc(TsProject::getCreateTime);
        }
        pageQuery.setOrderByColumn(null);
    }

    private void enrich(TsProjectVo vo) {
        if (vo.getOwnerDeptId() != null) {
            vo.setOwnerDeptName(deptService.selectDeptNameByIds(String.valueOf(vo.getOwnerDeptId())));
        }
        vo.setCreateByName(nick(vo.getCreateBy()));
        boolean readonly = READONLY.contains(vo.getProjectStatus());
        if (vo.getPlanEndDate() != null) {
            long days = (toLocal(vo.getPlanEndDate()).toEpochDay() - LocalDate.now().toEpochDay());
            vo.setRemainDays((int) days);
            vo.setOverdue(!readonly && days < 0);
        } else {
            vo.setOverdue(false);
        }
        boolean operable = CrmScope.canOperate(vo.getOwnerUserId(), vo.getOwnerDeptId(), vo.getCreateBy()) || isMember(vo.getProjectId());
        vo.setCanEdit(!readonly && operable);
        vo.setCanConfirm(isConfirmer() && (ACC_PENDING.equals(vo.getAcceptanceStatus()) || ACC_CLOSING.equals(vo.getAcceptanceStatus())));
    }

    private List<TsProjectDeliverableVo> listDeliverables(Long projectId) {
        List<TsProjectDeliverableVo> list = deliverableMapper.selectVoList(Wrappers.<TsProjectDeliverable>lambdaQuery()
            .eq(TsProjectDeliverable::getProjectId, projectId).orderByAsc(TsProjectDeliverable::getUploadTime));
        Map<String, Integer> ver = new HashMap<>();
        for (TsProjectDeliverableVo d : list) {
            String key = d.getDeliverableType() + "|" + d.getTitle();
            d.setVersion(ver.merge(key, 1, Integer::sum));
            d.setUploadUserName(nick(d.getUploadUserId()));
            if (d.getOssId() != null) {
                List<AttachmentVo> att = attachmentService.list(TsConstants.AttachBiz.PROJECT, d.getDeliverableId(), ATTACH_FIELD);
                if (!att.isEmpty()) {
                    d.setFileName(att.get(0).getFileName());
                    d.setUrl(att.get(0).getUrl());
                }
            }
        }
        Collections.reverse(list);
        return list;
    }

    // ================================================================== private · 权限 / 状态

    private TsProject requireWritable(Long projectId) {
        TsProject p = projectMapper.selectById(projectId);
        if (p == null) {
            throw new ServiceException("项目不存在");
        }
        if (READONLY.contains(p.getProjectStatus())) {
            throw new ServiceException("项目已" + (ST_CLOSED.equals(p.getProjectStatus()) ? "结项" : "终止") + "，处于只读状态");
        }
        if (!CrmScope.canOperate(p.getOwnerUserId(), p.getOwnerDeptId(), p.getCreateBy()) && !isMember(projectId)) {
            throw new ServiceException("仅项目负责人、成员或本部门负责人可操作该项目");
        }
        return p;
    }

    private TsProject requireConfirmable(Long projectId, String expectAcc, String action) {
        if (!isConfirmer()) {
            throw new ServiceException(action + "确认须由部门负责人或管理员操作");
        }
        TsProject p = projectMapper.selectById(projectId);
        if (p == null) {
            throw new ServiceException("项目不存在");
        }
        if (READONLY.contains(p.getProjectStatus())) {
            throw new ServiceException("项目处于只读状态");
        }
        if (!expectAcc.equals(p.getAcceptanceStatus())) {
            throw new ServiceException("当前无待确认的" + action + "申请");
        }
        if (CrmScope.level() == CrmScope.Level.DEPT && !Objects.equals(p.getOwnerDeptId(), LoginHelper.getDeptId())) {
            throw new ServiceException("仅本部门项目可确认" + action);
        }
        return p;
    }

    /** 确认人：ts_dept_leader 或 ADMIN_LIKE（superadmin / ts_admin / ts_operator） */
    private boolean isConfirmer() {
        return CrmScope.isLeaderOrAbove();
    }

    private boolean isMember(Long projectId) {
        return memberMapper.exists(Wrappers.<TsProjectMember>lambdaQuery().eq(TsProjectMember::getProjectId, projectId).eq(TsProjectMember::getUserId, LoginHelper.getUserId()));
    }

    private boolean canSee(Long ownerUserId, Long ownerDeptId, Long createBy, Long projectId) {
        return CrmScope.canOperate(ownerUserId, ownerDeptId, createBy) || isMember(projectId);
    }

    private static boolean resolveResult(TsProjectAcceptBo bo) {
        if (ACC_PASS.equals(bo.getResult())) {
            return true;
        }
        if (ACC_REJECT.equals(bo.getResult())) {
            if (StringUtils.isBlank(bo.getOpinion())) {
                throw new ServiceException("不通过时意见必填");
            }
            return false;
        }
        throw new ServiceException("确认结果须为 PASS 或 REJECT");
    }

    private void startIfPending(TsProject p) {
        if (ST_PENDING.equals(p.getProjectStatus())) {
            p.setProjectStatus(p.getPlanEndDate() != null && p.getPlanEndDate().before(todayDate()) ? ST_DELAYED : ST_IN_PROGRESS);
        }
    }

    // ================================================================== private · 写辅助

    private TsProject newProject(String name, Long oppId, Long orderId, String orderNo, String customer, BigDecimal amount,
                                 Long ownerId, String ownerName, Long ownerDept, Date start, Date end, String delivery) {
        TsProject p = new TsProject();
        p.setProjectNo(bizNoService.nextDaily(TsConstants.SeqKey.PROJECT));
        p.setProjectName(name);
        p.setOpportunityId(oppId);
        p.setOrderId(orderId);
        p.setOrderNo(orderNo);
        p.setCustomerName(customer);
        p.setSignAmount(amount);
        p.setOwnerUserId(ownerId);
        p.setOwnerName(ownerName);
        p.setOwnerDeptId(ownerDept);
        p.setPlanStartDate(start);
        p.setPlanEndDate(end);
        p.setDeliveryContent(delivery);
        p.setProjectStatus(ST_PENDING);
        p.setProgress(0);
        p.setRiskFlag(TsConstants.NO);
        p.setMilestoneTotal(0);
        p.setMilestoneDone(0);
        return p;
    }

    private void addMember(Long projectId, Long userId, String userName, String role) {
        TsProjectMember m = new TsProjectMember();
        m.setProjectId(projectId);
        m.setUserId(userId);
        m.setUserName(userName);
        m.setRoleName(role);
        memberMapper.insert(m);
    }

    private void replaceMembers(TsProject p, List<Long> memberIds) {
        memberMapper.delete(Wrappers.<TsProjectMember>lambdaQuery().eq(TsProjectMember::getProjectId, p.getProjectId()));
        addMember(p.getProjectId(), p.getOwnerUserId(), p.getOwnerName(), "项目经理");
        if (memberIds == null) {
            return;
        }
        List<Long> ids = memberIds.stream().filter(Objects::nonNull).distinct().filter(id -> !Objects.equals(id, p.getOwnerUserId())).toList();
        if (ids.size() > MAX_MEMBERS) {
            throw new ServiceException("项目成员不超过 " + MAX_MEMBERS + " 人");
        }
        for (Long id : ids) {
            String n = nick(id);
            if (StringUtils.isBlank(n)) {
                throw new ServiceException("成员不存在：" + id);
            }
            addMember(p.getProjectId(), id, n, "成员");
        }
    }

    private void refreshMilestoneStats(TsProject p) {
        long total = milestoneMapper.selectCount(Wrappers.<TsProjectMilestone>lambdaQuery().eq(TsProjectMilestone::getProjectId, p.getProjectId()));
        long done = milestoneMapper.selectCount(Wrappers.<TsProjectMilestone>lambdaQuery().eq(TsProjectMilestone::getProjectId, p.getProjectId()).eq(TsProjectMilestone::getDoneFlag, TsConstants.YES));
        p.setMilestoneTotal((int) total);
        p.setMilestoneDone((int) done);
    }

    private Long insertAcceptance(TsProject p, String type, TsProjectAcceptBo bo) {
        TsProjectAcceptance a = new TsProjectAcceptance();
        a.setProjectId(p.getProjectId());
        a.setAcceptanceType(type);
        a.setInitiateUserId(LoginHelper.getUserId());
        a.setInitiateTime(new Date());
        a.setOpinion(bo.getOpinion());
        acceptanceMapper.insert(a);
        if (bo.getOssIds() != null && !bo.getOssIds().isEmpty()) {
            for (Long oss : bo.getOssIds()) {
                TsProjectDeliverableBo d = new TsProjectDeliverableBo();
                d.setProjectId(p.getProjectId());
                d.setDeliverableType(TYPE_ACCEPT.equals(type) ? "ACCEPTANCE" : "CLOSE");
                d.setTitle(TYPE_ACCEPT.equals(type) ? "验收单" : "结项报告");
                d.setOssId(oss);
                addDeliverableInternal(p, d);
            }
        }
        return a.getAcceptanceId();
    }

    private void addDeliverableInternal(TsProject p, TsProjectDeliverableBo bo) {
        TsProjectDeliverable d = new TsProjectDeliverable();
        d.setProjectId(p.getProjectId());
        d.setDeliverableType(bo.getDeliverableType());
        d.setTitle(bo.getTitle());
        d.setOssId(bo.getOssId());
        d.setUploadUserId(LoginHelper.getUserId());
        d.setUploadTime(new Date());
        deliverableMapper.insert(d);
        attachmentService.replace(TsConstants.AttachBiz.PROJECT, d.getDeliverableId(), ATTACH_FIELD, List.of(bo.getOssId()));
    }

    private TsProjectAcceptance requirePendingRecord(Long projectId, String type) {
        TsProjectAcceptance a = acceptanceMapper.selectOne(Wrappers.<TsProjectAcceptance>lambdaQuery()
            .eq(TsProjectAcceptance::getProjectId, projectId).eq(TsProjectAcceptance::getAcceptanceType, type)
            .isNull(TsProjectAcceptance::getResult).orderByDesc(TsProjectAcceptance::getInitiateTime).last("limit 1"));
        if (a == null) {
            throw new ServiceException("未找到待确认记录");
        }
        if (Objects.equals(a.getInitiateUserId(), LoginHelper.getUserId()) && !LoginHelper.isSuperAdmin()) {
            throw new ServiceException("发起人与确认人不得为同一账号");
        }
        return a;
    }

    private void confirmRecord(TsProjectAcceptance a, boolean pass, String opinion) {
        a.setResult(pass ? ACC_PASS : ACC_REJECT);
        a.setOpinion(StringUtils.isNotBlank(opinion) ? opinion : a.getOpinion());
        a.setConfirmUserId(LoginHelper.getUserId());
        a.setConfirmTime(new Date());
        acceptanceMapper.updateById(a);
    }

    /** 发起验收 / 结项：本部门负责人待办（找不到则角色待办）+ 消息 */
    private void notifyLeader(TsProject p, String title, String todoType, Long accId, String perms) {
        List<Long> leaders = p.getOwnerDeptId() == null ? List.of() : jdbcTemplate.queryForList(
            "select u.user_id from sys_user u join sys_user_role ur on ur.user_id = u.user_id join sys_role r on r.role_id = ur.role_id"
                + " where u.dept_id = ? and u.status = '0' and u.del_flag = '0' and r.role_key = 'ts_dept_leader'", Long.class, p.getOwnerDeptId());
        if (leaders.isEmpty()) {
            todoService.createForRole(TsConstants.EndType.ECO, null, todoType, title, BIZ, p.getProjectId(), p.getProjectNo(), ROUTE_ACCEPT, perms, "ts_dept_leader", LoginHelper.getUserId());
        } else {
            for (Long uid : leaders) {
                todoService.createForUser(TsConstants.EndType.ECO, null, todoType, title, BIZ, p.getProjectId(), p.getProjectNo(), ROUTE_ACCEPT, perms, uid, LoginHelper.getUserId());
            }
            messageService.sendToUsers(MsgTypeEnum.TASK_REMIND.getCode(), null, title, "项目编号 " + p.getProjectNo() + "，负责人 " + p.getOwnerName(),
                BIZ, p.getProjectId(), ROUTE_ACCEPT + "?projectId=" + p.getProjectId(), leaders);
        }
    }

    private SysUserVo requireUser(Long uid) {
        SysUserVo u = sysUserService.selectUserById(uid);
        if (u == null) {
            throw new ServiceException("负责人不存在");
        }
        return u;
    }

    private String nick(Long uid) {
        return uid == null ? null : userService.selectNicknameById(uid);
    }

    private static void validatePlan(Date start, Date end) {
        if (start != null && end != null && end.before(start)) {
            throw new ServiceException("计划结束日期不得早于开始日期");
        }
    }

    private static LocalDate toLocal(Date d) {
        return d instanceof java.sql.Date sd ? sd.toLocalDate() : d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
    }

    private static Date todayDate() {
        return java.sql.Date.valueOf(LocalDate.now());
    }

    public static String yearWeek(LocalDate d) {
        return String.format("%dW%02d", d.get(IsoFields.WEEK_BASED_YEAR), d.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR));
    }

    private static Date plusDays(Date d, int days) {
        Calendar c = Calendar.getInstance();
        c.setTime(d);
        c.add(Calendar.DAY_OF_MONTH, days);
        return c.getTime();
    }
}
