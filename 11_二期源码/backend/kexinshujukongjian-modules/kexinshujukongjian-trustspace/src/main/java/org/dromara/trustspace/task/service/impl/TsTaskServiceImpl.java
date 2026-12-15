package org.dromara.trustspace.task.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.system.domain.vo.SysOssVo;
import org.dromara.system.service.ISysOssService;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.AttachmentService;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.message.enums.MsgTypeEnum;
import org.dromara.trustspace.message.domain.TsMessage;
import org.dromara.trustspace.message.mapper.TsMessageMapper;
import org.dromara.trustspace.message.service.ITsMessageService;
import org.dromara.trustspace.partner.domain.TsPartner;
import org.dromara.trustspace.partner.domain.TsPartnerCoopLog;
import org.dromara.trustspace.partner.enums.CoopStatusEnum;
import org.dromara.trustspace.partner.mapper.TsPartnerCoopLogMapper;
import org.dromara.trustspace.partner.mapper.TsPartnerMapper;
import org.dromara.trustspace.partner.service.support.PartnerSupport;
import org.dromara.trustspace.task.domain.*;
import org.dromara.trustspace.task.domain.bo.TsTaskActionBo;
import org.dromara.trustspace.task.domain.bo.TsTaskBo;
import org.dromara.trustspace.task.domain.bo.TsTaskQueryBo;
import org.dromara.trustspace.task.domain.bo.TsTaskReceiverBo;
import org.dromara.trustspace.task.domain.vo.*;
import org.dromara.trustspace.task.enums.TaskActionEnum;
import org.dromara.trustspace.task.enums.TaskStatusEnum;
import org.dromara.trustspace.task.mapper.*;
import org.dromara.trustspace.task.service.ITsTaskService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 任务协同实现
 * <p>
 * 约定：
 * <ul>
 *   <li>任务状态由受理人状态聚合：全部 DONE→DONE；任一 SUBMITTED→PENDING_ACCEPTANCE；任一 PENDING_ACCEPT→PENDING_ACCEPT；有 REJECTED→REJECTED；否则 IN_PROGRESS</li>
 *   <li>逾期：deadline 已过且未完成 → OVERDUE（写回时计算；查询时惰性标记 overdue=true）；OVERDUE 任务仍可继续流转</li>
 *   <li>分派 / 转交给伙伴：伙伴 coop_status 必须 ACTIVE，且已绑定登录账号</li>
 *   <li>待办：受理人 TASK_ACCEPT；分派人 TASK_ACCEPTANCE；bizType = TsConstants.TodoBiz.TASK</li>
 *   <li>伙伴合作记录：分派写 TASK、交付写 DELIVERY、验收通过写 ACCEPT（含评分）→ ts_partner_coop_log（W6 读）</li>
 * </ul>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class TsTaskServiceImpl implements ITsTaskService {

    private static final String BIZ = TsConstants.TodoBiz.TASK;
    private static final String ATTACH_FIELD = "task";
    private static final String ROUTE_ECO_MY = "/eco-admin/task/my";
    private static final String ROUTE_SPACE_TASK = "/space-admin/eco/task";
    private static final Set<String> TASK_TYPES = Set.of("MATERIAL", "DEMAND", "PRODUCT", "RECTIFY", "OTHER");
    private static final Set<String> PRIORITIES = Set.of("HIGH", "MEDIUM", "LOW");
    private static final Set<String> RECEIVER_TYPES = Set.of("PARTNER", "STAFF");
    private static final String R_PENDING = "PENDING_ACCEPT";
    private static final String R_IN_PROGRESS = "IN_PROGRESS";
    private static final String R_SUBMITTED = "SUBMITTED";
    private static final String R_DONE = "DONE";
    private static final String R_REJECTED = "REJECTED";
    private static final String R_TRANSFERRED = "TRANSFERRED";
    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "deadline", "deadline", "priority", "priority", "taskStatus", "taskStatus", "createTime", "createTime", "title", "title");

    private final TsTaskMapper taskMapper;
    private final TsTaskReceiverMapper receiverMapper;
    private final TsTaskDeliverableMapper deliverableMapper;
    private final TsTaskLogMapper logMapper;
    private final TsPartnerMapper partnerMapper;
    private final TsPartnerCoopLogMapper coopLogMapper;
    private final PartnerSupport support;
    private final BizNoService bizNoService;
    private final AttachmentService attachmentService;
    private final TodoService todoService;
    private final ITsMessageService messageService;
    private final TsMessageMapper messageMapper;
    private final UserService userService;
    private final ISysOssService ossService;

    // ------------------------------------------------------------------ 查询

    @Override
    public TableDataInfo<TsTaskVo> page(TsTaskQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsTask> lqw = buildWrapper(bo);
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        lqw.eq(spaceId != null && spaceId > 0, TsTask::getSpaceId, spaceId);
        if (!support.isAuditor() || Boolean.TRUE.equals(bo.getMineOnly())) {
            lqw.eq(TsTask::getAssignerId, LoginHelper.getUserId());
        }
        if (bo.getPartnerId() != null || bo.getReceiverId() != null) {
            List<Long> ids = receiverMapper.selectList(Wrappers.<TsTaskReceiver>lambdaQuery().select(TsTaskReceiver::getTaskId)
                    .eq(bo.getPartnerId() != null, TsTaskReceiver::getPartnerId, bo.getPartnerId())
                    .eq(bo.getReceiverId() != null, TsTaskReceiver::getReceiverId, bo.getReceiverId()))
                .stream().map(TsTaskReceiver::getTaskId).distinct().toList();
            if (ids.isEmpty()) {
                return TableDataInfo.build(new Page<>(1, 10));
            }
            lqw.in(TsTask::getTaskId, ids);
        }
        applyOrder(lqw, pageQuery);
        Page<TsTaskVo> page = taskMapper.selectVoPage(pageQuery.build(), lqw);
        enrichList(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public TableDataInfo<TsTaskVo> pageMine(TsTaskQueryBo bo, PageQuery pageQuery) {
        List<Long> ids = receiverMapper.selectList(Wrappers.<TsTaskReceiver>lambdaQuery().select(TsTaskReceiver::getTaskId)
                .eq(TsTaskReceiver::getReceiverId, LoginHelper.getUserId()).ne(TsTaskReceiver::getStatus, R_TRANSFERRED))
            .stream().map(TsTaskReceiver::getTaskId).distinct().toList();
        if (ids.isEmpty()) {
            return TableDataInfo.build(new Page<>(1, 10));
        }
        LambdaQueryWrapper<TsTask> lqw = buildWrapper(bo).in(TsTask::getTaskId, ids);
        applyOrder(lqw, pageQuery);
        Page<TsTaskVo> page = taskMapper.selectVoPage(pageQuery.build(), lqw);
        enrichList(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public TsTaskVo getById(Long taskId) {
        TsTask e = requireTask(taskId);
        checkVisible(e);
        TsTaskVo vo = MapstructUtils.convert(e, TsTaskVo.class);
        enrichList(List.of(vo));
        vo.setDeliverables(listDeliverables(taskId));
        vo.setLogs(logs(taskId));
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.TASK, taskId, ATTACH_FIELD));
        return vo;
    }

    @Override
    public List<TsTaskLogVo> logs(Long taskId) {
        return logMapper.selectVoList(Wrappers.<TsTaskLog>lambdaQuery().eq(TsTaskLog::getTaskId, taskId).orderByAsc(TsTaskLog::getOperateTime));
    }

    // ------------------------------------------------------------------ 流转

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long create(TsTaskBo bo) {
        if (!TASK_TYPES.contains(bo.getTaskType())) {
            throw new ServiceException("任务类型不合法");
        }
        if (!PRIORITIES.contains(bo.getPriority())) {
            throw new ServiceException("优先级不合法");
        }
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        if (spaceId == null) {
            throw new ServiceException("请先选择空间");
        }
        List<TsTaskReceiver> receivers = resolveReceivers(bo.getReceivers());
        TsTask e = MapstructUtils.convert(bo, TsTask.class);
        e.setTaskNo(bizNoService.nextDaily(TsConstants.SeqKey.TASK));
        e.setSpaceId(spaceId);
        e.setAssignerId(LoginHelper.getUserId());
        e.setAssignerName(LoginHelper.getLoginUser().getNickname());
        e.setTaskStatus(TaskStatusEnum.PENDING_ACCEPT.getCode());
        taskMapper.insert(e);
        if (bo.getAttachmentOssIds() != null && !bo.getAttachmentOssIds().isEmpty()) {
            attachmentService.replace(TsConstants.AttachBiz.TASK, e.getTaskId(), ATTACH_FIELD, bo.getAttachmentOssIds());
        }
        log(e.getTaskId(), TaskActionEnum.CREATE, "创建任务「" + e.getTitle() + "」");
        for (TsTaskReceiver r : receivers) {
            addReceiver(e, r, null);
        }
        return e.getTaskId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void assign(TsTaskActionBo bo) {
        TsTask e = requireTask(bo.getTaskId());
        checkAssigner(e);
        requireNotDone(e);
        if (bo.getReceivers() == null || bo.getReceivers().isEmpty()) {
            throw new ServiceException("请选择受理人");
        }
        Set<Long> existing = activeReceivers(e.getTaskId()).stream().map(TsTaskReceiver::getReceiverId).collect(Collectors.toSet());
        for (TsTaskReceiver r : resolveReceivers(bo.getReceivers())) {
            if (existing.contains(r.getReceiverId())) {
                throw new ServiceException("「" + r.getReceiverName() + "」已是该任务受理人");
            }
            addReceiver(e, r, null);
        }
        refreshStatus(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void transfer(TsTaskActionBo bo) {
        TsTask e = requireTask(bo.getTaskId());
        requireNotDone(e);
        if (bo.getReceivers() == null || bo.getReceivers().isEmpty()) {
            throw new ServiceException("请选择转交对象");
        }
        TsTaskReceiver from;
        if (isAssignerOrAuditor(e)) {
            from = bo.getFromReceiverId() != null ? receiverMapper.selectById(bo.getFromReceiverId()) : myReceiver(e.getTaskId());
            if (from == null) {
                throw new ServiceException("请指定被转交的受理人");
            }
        } else {
            from = requireMyReceiver(e.getTaskId());
        }
        if (!Objects.equals(from.getTaskId(), e.getTaskId()) || R_TRANSFERRED.equals(from.getStatus()) || R_DONE.equals(from.getStatus())) {
            throw new ServiceException("该受理记录不可转交");
        }
        TsTaskReceiver to = resolveReceivers(List.of(bo.getReceivers().get(0))).get(0);
        if (Objects.equals(to.getReceiverId(), from.getReceiverId())) {
            throw new ServiceException("不能转交给自己");
        }
        from.setStatus(R_TRANSFERRED);
        from.setFinishTime(new Date());
        receiverMapper.updateById(from);
        todoService.cancel(BIZ, e.getTaskId());
        addReceiver(e, to, from.getId());
        log(e.getTaskId(), TaskActionEnum.TRANSFER, from.getReceiverName() + " → " + to.getReceiverName() + (StringUtils.isBlank(bo.getOpinion()) ? "" : "：" + bo.getOpinion()));
        refreshStatus(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void accept(TsTaskActionBo bo) {
        TsTask e = requireTask(bo.getTaskId());
        TsTaskReceiver r = requireMyReceiver(e.getTaskId());
        if (!R_PENDING.equals(r.getStatus())) {
            throw new ServiceException("当前状态不可受理");
        }
        if (r.getPartnerId() != null) {
            TsPartner p = partnerMapper.selectById(r.getPartnerId());
            if (p == null || !CoopStatusEnum.ACTIVE.getCode().equals(p.getCoopStatus())) {
                throw new ServiceException("伙伴当前非合作中状态，不可受理任务");
            }
        }
        r.setStatus(R_IN_PROGRESS);
        r.setAcceptTime(new Date());
        receiverMapper.updateById(r);
        log(e.getTaskId(), TaskActionEnum.ACCEPT, r.getReceiverName() + " 受理任务");
        todoService.done(BIZ, e.getTaskId());
        refreshStatus(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deliver(TsTaskActionBo bo) {
        TsTask e = requireTask(bo.getTaskId());
        TsTaskReceiver r = requireMyReceiver(e.getTaskId());
        if (!R_IN_PROGRESS.equals(r.getStatus()) && !R_REJECTED.equals(r.getStatus())) {
            throw new ServiceException("请先受理任务后再提交交付物");
        }
        if (bo.getOssIds() == null || bo.getOssIds().isEmpty()) {
            throw new ServiceException("请至少上传 1 个交付物文件");
        }
        int ver = deliverableMapper.selectList(Wrappers.<TsTaskDeliverable>lambdaQuery().select(TsTaskDeliverable::getVersionNo)
                .eq(TsTaskDeliverable::getTaskId, e.getTaskId()).eq(TsTaskDeliverable::getReceiverId, r.getReceiverId()))
            .stream().map(TsTaskDeliverable::getVersionNo).filter(Objects::nonNull).max(Integer::compareTo).orElse(0) + 1;
        Map<Long, SysOssVo> ossMap = ossService.listByIds(bo.getOssIds()).stream().collect(Collectors.toMap(SysOssVo::getOssId, Function.identity(), (a, b) -> a));
        Date now = new Date();
        List<String> names = new ArrayList<>();
        for (Long ossId : new LinkedHashSet<>(bo.getOssIds())) {
            SysOssVo oss = ossMap.get(ossId);
            if (oss == null) {
                throw new ServiceException("文件不存在：" + ossId);
            }
            TsTaskDeliverable d = new TsTaskDeliverable();
            d.setTaskId(e.getTaskId());
            d.setReceiverId(r.getReceiverId());
            d.setOssId(ossId);
            d.setFileName(oss.getOriginalName());
            d.setVersionNo(ver);
            d.setStatus("SUBMITTED");
            d.setUploadTime(now);
            deliverableMapper.insert(d);
            names.add(oss.getOriginalName());
        }
        r.setStatus(R_SUBMITTED);
        r.setSubmitTime(now);
        receiverMapper.updateById(r);
        log(e.getTaskId(), TaskActionEnum.UPLOAD, "上传交付物 v" + ver + "：" + String.join("、", names));
        log(e.getTaskId(), TaskActionEnum.SUBMIT, r.getReceiverName() + " 提交验收" + (StringUtils.isBlank(bo.getOpinion()) ? "" : "：" + bo.getOpinion()));
        if (r.getPartnerId() != null) {
            coop(r.getPartnerId(), "DELIVERY", e, "提交交付物 v" + ver, null, R_SUBMITTED);
        }
        todoService.done(BIZ, e.getTaskId());
        if (e.getAssignerId() != null) {
            todoService.createForUser(TsConstants.EndType.SPACE, e.getSpaceId(), "TASK_ACCEPTANCE", "任务「" + e.getTitle() + "」待验收",
                BIZ, e.getTaskId(), e.getTaskNo(), ROUTE_SPACE_TASK, "ts:task:pass", e.getAssignerId(), LoginHelper.getUserId());
            messageService.sendToUsers(MsgTypeEnum.TASK_REMIND.getCode(), e.getSpaceId(), "任务待验收：" + e.getTitle(),
                r.getReceiverName() + " 已提交交付物 v" + ver + "，请及时验收。", BIZ, e.getTaskId(), ROUTE_SPACE_TASK, List.of(e.getAssignerId()));
        }
        refreshStatus(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void acceptance(TsTaskActionBo bo) {
        TsTask e = requireTask(bo.getTaskId());
        checkAssigner(e);
        List<TsTaskReceiver> submitted = activeReceivers(e.getTaskId()).stream().filter(r -> R_SUBMITTED.equals(r.getStatus())).toList();
        if (submitted.isEmpty()) {
            throw new ServiceException("没有待验收的交付物");
        }
        if (bo.getScore() != null && (bo.getScore().compareTo(BigDecimal.ZERO) < 0 || bo.getScore().compareTo(BigDecimal.valueOf(5)) > 0)) {
            throw new ServiceException("评分范围 0–5");
        }
        Date now = new Date();
        for (TsTaskReceiver r : submitted) {
            r.setStatus(R_DONE);
            r.setFinishTime(now);
            receiverMapper.updateById(r);
            TsTaskDeliverable upd = new TsTaskDeliverable();
            upd.setStatus("ACCEPTED");
            upd.setReviewTime(now);
            deliverableMapper.update(upd, Wrappers.<TsTaskDeliverable>lambdaQuery().eq(TsTaskDeliverable::getTaskId, e.getTaskId())
                .eq(TsTaskDeliverable::getReceiverId, r.getReceiverId()).eq(TsTaskDeliverable::getStatus, "SUBMITTED"));
            if (r.getPartnerId() != null) {
                coop(r.getPartnerId(), "ACCEPT", e, "任务验收通过", bo.getScore(), R_DONE);
                if (bo.getScore() != null) {
                    recalcRating(r.getPartnerId());
                }
            }
            messageService.sendToUsers(MsgTypeEnum.TASK_REMIND.getCode(), e.getSpaceId(), "任务验收通过：" + e.getTitle(),
                StringUtils.isBlank(bo.getOpinion()) ? "交付物已通过验收。" : "验收意见：" + bo.getOpinion(), BIZ, e.getTaskId(), ROUTE_ECO_MY, List.of(r.getReceiverId()));
        }
        log(e.getTaskId(), TaskActionEnum.ACCEPTANCE_PASS, "验收通过" + (bo.getScore() == null ? "" : "，评分 " + bo.getScore()) + (StringUtils.isBlank(bo.getOpinion()) ? "" : "：" + bo.getOpinion()));
        todoService.done(BIZ, e.getTaskId());
        refreshStatus(e);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void reject(TsTaskActionBo bo) {
        if (StringUtils.isBlank(bo.getOpinion())) {
            throw new ServiceException("驳回原因必填");
        }
        TsTask e = requireTask(bo.getTaskId());
        checkAssigner(e);
        boolean partial = bo.getDeliverableIds() != null && !bo.getDeliverableIds().isEmpty();
        List<TsTaskDeliverable> targets = deliverableMapper.selectList(Wrappers.<TsTaskDeliverable>lambdaQuery()
            .eq(TsTaskDeliverable::getTaskId, e.getTaskId()).eq(TsTaskDeliverable::getStatus, "SUBMITTED")
            .in(partial, TsTaskDeliverable::getDeliverableId, bo.getDeliverableIds()));
        if (targets.isEmpty()) {
            throw new ServiceException("没有可驳回的交付物");
        }
        Date now = new Date();
        Set<Long> receiverIds = new LinkedHashSet<>();
        for (TsTaskDeliverable d : targets) {
            d.setStatus("REJECTED");
            d.setRejectReason(bo.getOpinion());
            d.setReviewTime(now);
            deliverableMapper.updateById(d);
            receiverIds.add(d.getReceiverId());
        }
        for (Long rid : receiverIds) {
            TsTaskReceiver r = receiverMapper.selectOne(Wrappers.<TsTaskReceiver>lambdaQuery().eq(TsTaskReceiver::getTaskId, e.getTaskId())
                .eq(TsTaskReceiver::getReceiverId, rid).ne(TsTaskReceiver::getStatus, R_TRANSFERRED).last("limit 1"));
            if (r != null && R_SUBMITTED.equals(r.getStatus())) {
                r.setStatus(R_REJECTED);
                receiverMapper.updateById(r);
            }
            messageService.sendToUsers(MsgTypeEnum.TASK_REMIND.getCode(), e.getSpaceId(), "交付物被驳回：" + e.getTitle(),
                "驳回原因：" + bo.getOpinion() + "。请修改后重新提交。", BIZ, e.getTaskId(), ROUTE_ECO_MY, List.of(rid));
        }
        log(e.getTaskId(), TaskActionEnum.ACCEPTANCE_REJECT, "驳回 " + targets.size() + " 项交付物：" + bo.getOpinion());
        todoService.done(BIZ, e.getTaskId());
        refreshStatus(e);
    }

    // ------------------------------------------------------------------ 逾期扫描

    private static final String OVERDUE_TITLE_PREFIX = "任务已逾期：";

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TsTaskOverdueScanVo overdueScan() {
        TsTaskOverdueScanVo vo = new TsTaskOverdueScanVo();
        Date now = new Date();
        List<TsTask> list = taskMapper.selectList(Wrappers.<TsTask>lambdaQuery()
            .lt(TsTask::getDeadline, now)
            .ne(TsTask::getTaskStatus, TaskStatusEnum.DONE.getCode())
            .orderByAsc(TsTask::getDeadline));
        vo.setScanned(list.size());
        if (list.isEmpty()) {
            return vo;
        }
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 0);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        Date dayStart = c.getTime();
        List<Long> ids = list.stream().map(TsTask::getTaskId).toList();
        // 同日已提醒的任务（以 ts_message 判重 → 幂等）
        Set<Long> remindedToday = messageMapper.selectList(Wrappers.<TsMessage>lambdaQuery()
                .select(TsMessage::getBizId)
                .eq(TsMessage::getBizType, BIZ)
                .eq(TsMessage::getMsgType, MsgTypeEnum.TASK_REMIND.getCode())
                .likeRight(TsMessage::getTitle, OVERDUE_TITLE_PREFIX)
                .ge(TsMessage::getSendTime, dayStart)
                .in(TsMessage::getBizId, ids))
            .stream().map(TsMessage::getBizId).collect(Collectors.toSet());
        Map<Long, List<TsTaskReceiver>> recMap = receiverMapper.selectList(Wrappers.<TsTaskReceiver>lambdaQuery()
                .in(TsTaskReceiver::getTaskId, ids).notIn(TsTaskReceiver::getStatus, R_TRANSFERRED, R_DONE))
            .stream().collect(Collectors.groupingBy(TsTaskReceiver::getTaskId));
        for (TsTask e : list) {
            if (!TaskStatusEnum.OVERDUE.getCode().equals(e.getTaskStatus())) {
                TsTask upd = new TsTask();
                upd.setTaskId(e.getTaskId());
                upd.setTaskStatus(TaskStatusEnum.OVERDUE.getCode());
                taskMapper.updateById(upd);
                vo.setMarked(vo.getMarked() + 1);
            }
            if (remindedToday.contains(e.getTaskId())) {
                vo.setSkipped(vo.getSkipped() + 1);
                continue;
            }
            Set<Long> targets = new LinkedHashSet<>();
            recMap.getOrDefault(e.getTaskId(), List.of()).forEach(r -> targets.add(r.getReceiverId()));
            if (e.getAssignerId() != null) {
                targets.add(e.getAssignerId());
            }
            if (targets.isEmpty()) {
                continue;
            }
            long days = Math.max(1, (now.getTime() - e.getDeadline().getTime()) / 86400000L);
            messageService.sendToUsers(MsgTypeEnum.TASK_REMIND.getCode(), e.getSpaceId(), OVERDUE_TITLE_PREFIX + e.getTitle(),
                "任务「" + e.getTitle() + "」（" + e.getTaskNo() + "）已逾期 " + days + " 天，截止时间 "
                    + new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm").format(e.getDeadline()) + "，请受理人尽快处理、分派人跟进。",
                BIZ, e.getTaskId(), ROUTE_SPACE_TASK, targets);
            vo.setNotified(vo.getNotified() + 1);
            vo.getNotifiedTaskNos().add(e.getTaskNo());
        }
        log.info("[W3] 任务逾期扫描：scanned={} marked={} notified={} skipped={}", vo.getScanned(), vo.getMarked(), vo.getNotified(), vo.getSkipped());
        return vo;
    }

    // ------------------------------------------------------------------ private: 受理人

    private List<TsTaskReceiver> resolveReceivers(List<TsTaskReceiverBo> bos) {
        List<TsTaskReceiver> out = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        for (TsTaskReceiverBo b : bos) {
            if (!RECEIVER_TYPES.contains(b.getReceiverType())) {
                throw new ServiceException("受理人类型不合法");
            }
            TsTaskReceiver r = new TsTaskReceiver();
            r.setReceiverType(b.getReceiverType());
            if ("PARTNER".equals(b.getReceiverType())) {
                if (b.getPartnerId() == null) {
                    throw new ServiceException("请选择受理伙伴");
                }
                TsPartner p = partnerMapper.selectById(b.getPartnerId());
                if (p == null) {
                    throw new ServiceException("伙伴不存在");
                }
                if (!CoopStatusEnum.ACTIVE.getCode().equals(p.getCoopStatus())) {
                    throw new ServiceException("伙伴「" + p.getPartnerName() + "」当前为「" + CoopStatusEnum.valueOf(p.getCoopStatus()).getLabel() + "」，不可分派任务");
                }
                if (p.getAccountUserId() == null) {
                    throw new ServiceException("伙伴「" + p.getPartnerName() + "」未绑定登录账号，无法受理任务");
                }
                r.setPartnerId(p.getPartnerId());
                r.setReceiverId(p.getAccountUserId());
                r.setReceiverName(p.getPartnerName());
            } else {
                if (b.getReceiverId() == null) {
                    throw new ServiceException("请选择内部受理人");
                }
                String nick = userService.selectNicknameById(b.getReceiverId());
                if (StringUtils.isBlank(nick)) {
                    throw new ServiceException("内部受理人不存在");
                }
                r.setReceiverId(b.getReceiverId());
                r.setReceiverName(nick);
            }
            if (!seen.add(r.getReceiverId())) {
                throw new ServiceException("受理人重复：" + r.getReceiverName());
            }
            out.add(r);
        }
        return out;
    }

    private void addReceiver(TsTask e, TsTaskReceiver r, Long transferredFrom) {
        r.setTaskId(e.getTaskId());
        r.setStatus(R_PENDING);
        r.setTransferredFrom(transferredFrom);
        receiverMapper.insert(r);
        boolean partner = r.getPartnerId() != null;
        log(e.getTaskId(), TaskActionEnum.ASSIGN, "分派给 " + r.getReceiverName() + (partner ? "（伙伴）" : "（内部）"));
        todoService.createForUser(partner ? TsConstants.EndType.ECO : TsConstants.EndType.SPACE, e.getSpaceId(), "TASK_ACCEPT",
            "任务「" + e.getTitle() + "」待受理", BIZ, e.getTaskId(), e.getTaskNo(), partner ? ROUTE_ECO_MY : ROUTE_SPACE_TASK,
            "ts:task:accept", r.getReceiverId(), LoginHelper.getUserId());
        messageService.sendToUsers(MsgTypeEnum.TASK_REMIND.getCode(), e.getSpaceId(), "新任务待受理：" + e.getTitle(),
            "截止 " + StringUtils.substring(String.valueOf(e.getDeadline()), 0, 16) + "，请及时受理。", BIZ, e.getTaskId(),
            partner ? ROUTE_ECO_MY : ROUTE_SPACE_TASK, List.of(r.getReceiverId()));
        if (partner) {
            coop(r.getPartnerId(), "TASK", e, "分派任务", null, R_PENDING);
        }
    }

    private List<TsTaskReceiver> activeReceivers(Long taskId) {
        return receiverMapper.selectList(Wrappers.<TsTaskReceiver>lambdaQuery().eq(TsTaskReceiver::getTaskId, taskId)
            .ne(TsTaskReceiver::getStatus, R_TRANSFERRED).orderByAsc(TsTaskReceiver::getId));
    }

    private TsTaskReceiver myReceiver(Long taskId) {
        return receiverMapper.selectOne(Wrappers.<TsTaskReceiver>lambdaQuery().eq(TsTaskReceiver::getTaskId, taskId)
            .eq(TsTaskReceiver::getReceiverId, LoginHelper.getUserId()).ne(TsTaskReceiver::getStatus, R_TRANSFERRED).last("limit 1"));
    }

    private TsTaskReceiver requireMyReceiver(Long taskId) {
        TsTaskReceiver r = myReceiver(taskId);
        if (r == null) {
            throw new ServiceException("您不是该任务的受理人");
        }
        return r;
    }

    // ------------------------------------------------------------------ private: 状态 / 校验

    private void refreshStatus(TsTask e) {
        List<TsTaskReceiver> rs = activeReceivers(e.getTaskId());
        String status;
        if (rs.isEmpty()) {
            status = TaskStatusEnum.PENDING_ACCEPT.getCode();
        } else if (rs.stream().allMatch(r -> R_DONE.equals(r.getStatus()))) {
            status = TaskStatusEnum.DONE.getCode();
        } else if (rs.stream().anyMatch(r -> R_SUBMITTED.equals(r.getStatus()))) {
            status = TaskStatusEnum.PENDING_ACCEPTANCE.getCode();
        } else if (rs.stream().anyMatch(r -> R_PENDING.equals(r.getStatus()))) {
            status = TaskStatusEnum.PENDING_ACCEPT.getCode();
        } else if (rs.stream().anyMatch(r -> R_REJECTED.equals(r.getStatus()))) {
            status = TaskStatusEnum.REJECTED.getCode();
        } else {
            status = TaskStatusEnum.IN_PROGRESS.getCode();
        }
        boolean done = TaskStatusEnum.DONE.getCode().equals(status);
        if (!done && e.getDeadline() != null && e.getDeadline().before(new Date())) {
            status = TaskStatusEnum.OVERDUE.getCode();
        }
        TsTask upd = new TsTask();
        upd.setTaskId(e.getTaskId());
        upd.setTaskStatus(status);
        if (done) {
            upd.setFinishTime(new Date());
        }
        taskMapper.updateById(upd);
        e.setTaskStatus(status);
    }

    private TsTask requireTask(Long taskId) {
        TsTask e = taskMapper.selectById(taskId);
        if (e == null) {
            throw new ServiceException("任务不存在");
        }
        return e;
    }

    private void requireNotDone(TsTask e) {
        if (TaskStatusEnum.DONE.getCode().equals(e.getTaskStatus())) {
            throw new ServiceException("任务已完成，不可再操作");
        }
    }

    private boolean isAssignerOrAuditor(TsTask e) {
        return support.isAuditor() || Objects.equals(e.getAssignerId(), LoginHelper.getUserId());
    }

    private void checkAssigner(TsTask e) {
        if (!isAssignerOrAuditor(e)) {
            throw new ServiceException("仅任务分派人或管理员可操作");
        }
    }

    private void checkVisible(TsTask e) {
        if (isAssignerOrAuditor(e) || myReceiver(e.getTaskId()) != null) {
            return;
        }
        if (support.isStaff() && Objects.equals(e.getCreateBy(), LoginHelper.getUserId())) {
            return;
        }
        throw new ServiceException("无权查看该任务");
    }

    private LambdaQueryWrapper<TsTask> buildWrapper(TsTaskQueryBo bo) {
        LambdaQueryWrapper<TsTask> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsTask::getTitle, kw).or().likeRight(TsTask::getTaskNo, kw.toUpperCase()).or().like(TsTask::getRefName, kw));
        }
        lqw.in(notEmpty(bo.getTaskTypes()), TsTask::getTaskType, bo.getTaskTypes());
        lqw.in(notEmpty(bo.getTaskStatusList()), TsTask::getTaskStatus, bo.getTaskStatusList());
        lqw.in(notEmpty(bo.getPriorities()), TsTask::getPriority, bo.getPriorities());
        lqw.ge(bo.getDeadlineFrom() != null, TsTask::getDeadline, bo.getDeadlineFrom());
        lqw.le(bo.getDeadlineTo() != null, TsTask::getDeadline, bo.getDeadlineTo());
        if (Boolean.TRUE.equals(bo.getOverdueOnly())) {
            lqw.ne(TsTask::getTaskStatus, TaskStatusEnum.DONE.getCode()).lt(TsTask::getDeadline, new Date());
        }
        return lqw;
    }

    private void applyOrder(LambdaQueryWrapper<TsTask> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.containsKey(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "deadline" -> lqw.orderBy(true, asc, TsTask::getDeadline);
                case "priority" -> lqw.orderBy(true, asc, TsTask::getPriority);
                case "taskStatus" -> lqw.orderBy(true, asc, TsTask::getTaskStatus);
                case "title" -> lqw.orderBy(true, asc, TsTask::getTitle);
                default -> lqw.orderBy(true, asc, TsTask::getCreateTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            lqw.last("order by case task_status when 'DONE' then 1 else 0 end, deadline asc");
        }
    }

    private void enrichList(List<TsTaskVo> list) {
        if (list.isEmpty()) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        Date now = new Date();
        List<Long> ids = list.stream().map(TsTaskVo::getTaskId).toList();
        Map<Long, List<TsTaskReceiver>> recMap = receiverMapper.selectList(Wrappers.<TsTaskReceiver>lambdaQuery().in(TsTaskReceiver::getTaskId, ids)
            .orderByAsc(TsTaskReceiver::getId)).stream().collect(Collectors.groupingBy(TsTaskReceiver::getTaskId));
        Map<Long, Long> delCount = deliverableMapper.selectList(Wrappers.<TsTaskDeliverable>lambdaQuery().select(TsTaskDeliverable::getTaskId).in(TsTaskDeliverable::getTaskId, ids))
            .stream().collect(Collectors.groupingBy(TsTaskDeliverable::getTaskId, Collectors.counting()));
        Map<Long, String> spaces = support.spaceNames(list.stream().map(TsTaskVo::getSpaceId).toList());
        Map<Long, String> spaceCodes = support.spaceCodes(list.stream().map(TsTaskVo::getSpaceId).toList());
        List<Long> pids = recMap.values().stream().flatMap(List::stream).map(TsTaskReceiver::getPartnerId).filter(Objects::nonNull).distinct().toList();
        Map<Long, String> partnerNames = pids.isEmpty() ? Map.of() : partnerMapper.selectList(Wrappers.<TsPartner>lambdaQuery()
            .select(TsPartner::getPartnerId, TsPartner::getPartnerName).in(TsPartner::getPartnerId, pids)).stream().collect(Collectors.toMap(TsPartner::getPartnerId, TsPartner::getPartnerName, (a, b) -> a));
        for (TsTaskVo vo : list) {
            List<TsTaskReceiver> rs = recMap.getOrDefault(vo.getTaskId(), List.of());
            List<TsTaskReceiver> active = rs.stream().filter(r -> !R_TRANSFERRED.equals(r.getStatus())).toList();
            vo.setSpaceName(spaces.get(vo.getSpaceId()));
            vo.setSpaceCode(spaceCodes.get(vo.getSpaceId()));
            vo.setReceiverNames(active.stream().map(TsTaskReceiver::getReceiverName).collect(Collectors.joining("、")));
            vo.setDeliverableCount(delCount.getOrDefault(vo.getTaskId(), 0L).intValue());
            boolean done = TaskStatusEnum.DONE.getCode().equals(vo.getTaskStatus());
            boolean overdue = !done && vo.getDeadline() != null && vo.getDeadline().before(now);
            vo.setOverdue(overdue);
            if (overdue) {
                vo.setTaskStatus(TaskStatusEnum.OVERDUE.getCode());
            }
            vo.setDaysLeft(vo.getDeadline() == null ? null : (vo.getDeadline().getTime() - now.getTime()) / 86400000L);
            vo.setReceivers(rs.stream().map(r -> {
                TsTaskReceiverVo rv = MapstructUtils.convert(r, TsTaskReceiverVo.class);
                rv.setPartnerName(r.getPartnerId() == null ? null : partnerNames.get(r.getPartnerId()));
                return rv;
            }).toList());
            TsTaskReceiver mine = active.stream().filter(r -> Objects.equals(r.getReceiverId(), uid)).findFirst().orElse(null);
            vo.setMyReceiver(mine == null ? null : MapstructUtils.convert(mine, TsTaskReceiverVo.class));
            vo.setActions(actionsFor(vo, mine, active, done));
        }
    }

    private List<String> actionsFor(TsTaskVo vo, TsTaskReceiver mine, List<TsTaskReceiver> active, boolean done) {
        List<String> a = new ArrayList<>();
        if (done) {
            return a;
        }
        if (mine != null) {
            if (R_PENDING.equals(mine.getStatus())) {
                a.add("accept");
            }
            if (R_IN_PROGRESS.equals(mine.getStatus()) || R_REJECTED.equals(mine.getStatus())) {
                a.add("deliver");
            }
            if (!R_DONE.equals(mine.getStatus())) {
                a.add("transfer");
            }
        }
        if (support.isAuditor() || Objects.equals(vo.getAssignerId(), LoginHelper.getUserId())) {
            a.add("assign");
            if (active.stream().anyMatch(r -> !R_DONE.equals(r.getStatus()))) {
                a.add("transfer");
            }
            if (active.stream().anyMatch(r -> R_SUBMITTED.equals(r.getStatus()))) {
                a.add("acceptance");
                a.add("reject");
            }
        }
        return a.stream().distinct().toList();
    }

    private List<TsTaskDeliverableVo> listDeliverables(Long taskId) {
        List<TsTaskDeliverable> list = deliverableMapper.selectList(Wrappers.<TsTaskDeliverable>lambdaQuery().eq(TsTaskDeliverable::getTaskId, taskId)
            .orderByDesc(TsTaskDeliverable::getVersionNo).orderByDesc(TsTaskDeliverable::getUploadTime));
        if (list.isEmpty()) {
            return List.of();
        }
        List<Long> ossIds = list.stream().map(TsTaskDeliverable::getOssId).filter(Objects::nonNull).distinct().toList();
        Map<Long, SysOssVo> ossMap = ossIds.isEmpty() ? Map.of() : ossService.listByIds(ossIds).stream().collect(Collectors.toMap(SysOssVo::getOssId, Function.identity(), (a, b) -> a));
        Map<Long, String> names = receiverMapper.selectList(Wrappers.<TsTaskReceiver>lambdaQuery().eq(TsTaskReceiver::getTaskId, taskId))
            .stream().collect(Collectors.toMap(TsTaskReceiver::getReceiverId, TsTaskReceiver::getReceiverName, (a, b) -> a));
        return list.stream().map(d -> {
            TsTaskDeliverableVo vo = MapstructUtils.convert(d, TsTaskDeliverableVo.class);
            vo.setReceiverName(names.get(d.getReceiverId()));
            SysOssVo oss = ossMap.get(d.getOssId());
            if (oss != null) {
                vo.setUrl(oss.getUrl());
                if (StringUtils.isBlank(vo.getFileName())) {
                    vo.setFileName(oss.getOriginalName());
                }
            }
            return vo;
        }).toList();
    }

    private void log(Long taskId, TaskActionEnum action, String content) {
        TsTaskLog l = new TsTaskLog();
        l.setTaskId(taskId);
        l.setAction(action.getCode());
        l.setContent(StringUtils.substring(content, 0, 1000));
        l.setOperatorId(LoginHelper.getUserId());
        l.setOperatorName(LoginHelper.getLoginUser().getNickname());
        l.setOperateTime(new Date());
        logMapper.insert(l);
    }

    private void coop(Long partnerId, String type, TsTask e, String title, BigDecimal score, String result) {
        TsPartnerCoopLog c = new TsPartnerCoopLog();
        c.setPartnerId(partnerId);
        c.setLogType(type);
        c.setRefType("TASK");
        c.setRefId(e.getTaskId());
        c.setTitle(StringUtils.substring(title + "：" + e.getTitle(), 0, 200));
        c.setScore(score);
        c.setResult(result);
        c.setOperatorId(LoginHelper.getUserId());
        c.setOperatorName(LoginHelper.getLoginUser().getNickname());
        c.setLogTime(new Date());
        coopLogMapper.insert(c);
        TsPartner upd = new TsPartner();
        upd.setPartnerId(partnerId);
        upd.setLastCoopTime(new Date());
        partnerMapper.updateById(upd);
    }

    private void recalcRating(Long partnerId) {
        List<TsPartnerCoopLog> ratings = coopLogMapper.selectList(Wrappers.<TsPartnerCoopLog>lambdaQuery().select(TsPartnerCoopLog::getScore)
            .eq(TsPartnerCoopLog::getPartnerId, partnerId).in(TsPartnerCoopLog::getLogType, "RATING", "ACCEPT").isNotNull(TsPartnerCoopLog::getScore));
        if (ratings.isEmpty()) {
            return;
        }
        BigDecimal sum = ratings.stream().map(TsPartnerCoopLog::getScore).reduce(BigDecimal.ZERO, BigDecimal::add);
        TsPartner upd = new TsPartner();
        upd.setPartnerId(partnerId);
        upd.setRatingScore(sum.divide(BigDecimal.valueOf(ratings.size()), 1, RoundingMode.HALF_UP));
        partnerMapper.updateById(upd);
    }

    private static boolean notEmpty(List<?> l) {
        return l != null && !l.isEmpty();
    }
}
