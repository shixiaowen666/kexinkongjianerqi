package org.dromara.trustspace.report.service.impl;

import cn.dev33.satoken.stp.StpUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.report.domain.TsReport;
import org.dromara.trustspace.report.domain.TsReportTask;
import org.dromara.trustspace.report.domain.bo.TsReportTaskBo;
import org.dromara.trustspace.report.domain.bo.TsReportTaskQueryBo;
import org.dromara.trustspace.report.domain.vo.TsReportTaskVo;
import org.dromara.trustspace.report.domain.vo.TsReportTemplateVo;
import org.dromara.trustspace.report.enums.ReportTaskStatusEnum;
import org.dromara.trustspace.report.mapper.TsReportMapper;
import org.dromara.trustspace.report.mapper.TsReportTaskMapper;
import org.dromara.trustspace.report.service.ITsReportTaskService;
import org.dromara.trustspace.report.service.support.ReportGenerator;
import org.dromara.trustspace.report.service.support.ReportTemplateRegistry;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 报告任务实现：去重（uk_ts_report_task_dedup）→ BG 编号 → QUEUED → 事务提交后 @Async 生成；重试上限 3；取消仅本人或管理员
 * <p>
 * 数据权限：管理员 / 操作员全量；其他角色仅本人创建或收件人为本人的任务。
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsReportTaskServiceImpl implements ITsReportTaskService {

    private static final int MAX_RETRY = 3;
    private static final Set<String> ADMIN_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final Set<String> FORMATS = Set.of("PDF", "DOCX");

    private final TsReportTaskMapper taskMapper;
    private final TsReportMapper reportMapper;
    private final ReportGenerator generator;
    private final BizNoService bizNoService;
    private final TodoService todoService;
    private final ITsSpaceService spaceService;
    private final UserService userService;

    @Override
    public List<TsReportTemplateVo> templates() {
        return ReportTemplateRegistry.templates();
    }

    @Override
    public TableDataInfo<TsReportTaskVo> page(TsReportTaskQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsReportTask> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.likeRight(TsReportTask::getTaskNo, kw).or().like(TsReportTask::getReportTitle, kw));
        }
        lqw.in(bo.getTemplateCodes() != null && !bo.getTemplateCodes().isEmpty(), TsReportTask::getTemplateCode, bo.getTemplateCodes());
        lqw.in(bo.getStatusList() != null && !bo.getStatusList().isEmpty(), TsReportTask::getTaskStatus, bo.getStatusList());
        lqw.eq(StringUtils.isNotBlank(bo.getSpaceScope()), TsReportTask::getSpaceScope, bo.getSpaceScope());
        lqw.eq(bo.getSpaceId() != null, TsReportTask::getSpaceId, bo.getSpaceId());
        lqw.ge(bo.getCreateTimeFrom() != null, TsReportTask::getCreateTime, bo.getCreateTimeFrom());
        lqw.le(bo.getCreateTimeTo() != null, TsReportTask::getCreateTime, bo.getCreateTimeTo());
        Long uid = LoginHelper.getUserId();
        if (Boolean.TRUE.equals(bo.getMineOnly())) {
            lqw.eq(TsReportTask::getCreateBy, uid);
        } else if (!isAdmin()) {
            lqw.and(w -> w.eq(TsReportTask::getCreateBy, uid)
                .or().eq(TsReportTask::getNotifyUserIds, String.valueOf(uid))
                .or().likeRight(TsReportTask::getNotifyUserIds, uid + ",")
                .or().like(TsReportTask::getNotifyUserIds, "," + uid + ",")
                .or().likeLeft(TsReportTask::getNotifyUserIds, "," + uid));
        }
        applySort(lqw, pageQuery);
        Page<TsReportTaskVo> page = taskMapper.selectVoPage(pageQuery.build(), lqw);
        Map<Long, String> spaceNames = spaceNames(page.getRecords().stream().map(TsReportTaskVo::getSpaceId).collect(Collectors.toList()));
        page.getRecords().forEach(v -> enrich(v, spaceNames));
        return TableDataInfo.build(page);
    }

    @Override
    public TsReportTaskVo getById(Long taskId) {
        TsReportTask task = requireTask(taskId);
        if (!canView(task)) {
            throw new ServiceException("仅可查看本人创建或抄送本人的报告任务");
        }
        TsReportTaskVo vo = taskMapper.selectVoById(taskId);
        enrich(vo, spaceNames(List.of(vo.getSpaceId() == null ? -1L : vo.getSpaceId())));
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long create(TsReportTaskBo bo) {
        if (!ReportTemplateRegistry.isTemplate(bo.getTemplateCode())) {
            throw new ServiceException("未知报告模板：" + bo.getTemplateCode());
        }
        String period = bo.getPeriodValue().trim();
        ReportTemplateRegistry.parsePeriod(bo.getTemplateCode(), period);
        List<String> sections = ReportTemplateRegistry.normalizeSections(bo.getSections());
        String scope = StringUtils.upperCase(bo.getSpaceScope().trim());
        String scopeName = "全部空间";
        Long spaceId = null;
        if (ReportTemplateRegistry.SCOPE_SPACE.equals(scope)) {
            if (bo.getSpaceId() == null) {
                throw new ServiceException("指定空间范围时必须选择子空间");
            }
            TsSpace space = spaceService.getEntity(bo.getSpaceId());
            if (space == null) {
                throw new ServiceException("子空间不存在");
            }
            spaceService.checkAccess(space.getSpaceId());
            spaceId = space.getSpaceId();
            scopeName = space.getSpaceName();
        } else if (!ReportTemplateRegistry.SCOPE_ALL.equals(scope)) {
            throw new ServiceException("空间范围仅支持 ALL / SPACE");
        } else if (!isAdmin()) {
            // 与 W6 经营分析口径一致：仅 superadmin / ts_admin / ts_operator 可看「全部空间」，其他角色须指定有访问权限的子空间
            throw new ServiceException("当前角色仅可生成指定子空间的报告，请选择空间范围为「指定子空间」");
        }
        String format = StringUtils.isBlank(bo.getExportFormat()) ? "PDF" : bo.getExportFormat().trim().toUpperCase();
        if (!FORMATS.contains(format)) {
            throw new ServiceException("导出格式仅支持 PDF / DOCX");
        }
        Long uid = LoginHelper.getUserId();
        // 去重：同模板 + 周期 + 范围 + 格式 + 人（与 uk_ts_report_task_dedup 一致；失败任务允许重建）
        LambdaQueryWrapper<TsReportTask> dup = Wrappers.<TsReportTask>lambdaQuery()
            .eq(TsReportTask::getTemplateCode, bo.getTemplateCode()).eq(TsReportTask::getPeriodValue, period)
            .eq(TsReportTask::getSpaceScope, scope).eq(TsReportTask::getExportFormat, format).eq(TsReportTask::getCreateBy, uid);
        if (spaceId == null) {
            dup.isNull(TsReportTask::getSpaceId);
        } else {
            dup.eq(TsReportTask::getSpaceId, spaceId);
        }
        TsReportTask exist = taskMapper.selectOne(dup, false);
        if (exist != null) {
            throw new ServiceException("同参数任务已存在（" + exist.getTaskNo() + "，" + statusLabel(exist.getTaskStatus()) + "），请勿重复创建");
        }
        TsReportTask task = new TsReportTask();
        task.setTaskNo(bizNoService.nextDaily(TsConstants.SeqKey.REPORT));
        task.setTemplateCode(bo.getTemplateCode());
        task.setPeriodValue(period);
        task.setSpaceScope(scope);
        task.setSpaceId(spaceId);
        task.setSections(String.join(",", sections));
        task.setExportFormat(format);
        task.setReportTitle(StringUtils.isBlank(bo.getReportTitle()) ? ReportTemplateRegistry.defaultTitle(bo.getTemplateCode(), period, scopeName) : bo.getReportTitle().trim());
        if (bo.getNotifyUserIds() != null && !bo.getNotifyUserIds().isEmpty()) {
            task.setNotifyUserIds(bo.getNotifyUserIds().stream().filter(Objects::nonNull).distinct().map(String::valueOf).collect(Collectors.joining(",")));
        }
        task.setTaskStatus(ReportTaskStatusEnum.QUEUED.getCode());
        task.setProgress(0);
        task.setRetryCount(0);
        try {
            taskMapper.insert(task);
        } catch (org.springframework.dao.DuplicateKeyException e) {
            throw new ServiceException("同参数任务已存在，请勿重复创建");
        }
        todoService.createForUser(TsConstants.EndType.SPACE, spaceId, TsConstants.TodoBiz.REPORT,
            "报告「" + task.getReportTitle() + "」生成中", TsConstants.TodoBiz.REPORT, task.getTaskId(), task.getTaskNo(),
            ReportGenerator.ROUTE, "ts:report:query", uid, uid);
        kickoff(task.getTaskId());
        return task.getTaskId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void retry(Long taskId) {
        TsReportTask task = requireTask(taskId);
        checkOwner(task, "仅任务创建人或管理员可重试");
        if (!ReportTaskStatusEnum.FAILED.getCode().equals(task.getTaskStatus())) {
            throw new ServiceException("仅失败的任务可以重试");
        }
        int retry = task.getRetryCount() == null ? 0 : task.getRetryCount();
        if (retry >= MAX_RETRY) {
            throw new ServiceException("重试次数已达上限（" + MAX_RETRY + " 次），请调整参数后重新创建");
        }
        TsReportTask upd = new TsReportTask();
        upd.setTaskId(taskId);
        upd.setTaskStatus(ReportTaskStatusEnum.QUEUED.getCode());
        upd.setProgress(0);
        upd.setRetryCount(retry + 1);
        upd.setFailReason(null);
        upd.setReportId(null);
        upd.setStartTime(null);
        upd.setEndTime(null);
        int n = taskMapper.update(upd, Wrappers.<TsReportTask>lambdaUpdate().eq(TsReportTask::getTaskId, taskId)
            .eq(TsReportTask::getTaskStatus, ReportTaskStatusEnum.FAILED.getCode())
            .set(TsReportTask::getFailReason, null).set(TsReportTask::getStartTime, null).set(TsReportTask::getEndTime, null));
        if (n == 0) {
            throw new ServiceException("任务状态已变化，请刷新后重试");
        }
        todoService.done(TsConstants.TodoBiz.REPORT, taskId);
        kickoff(taskId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void cancel(Long taskId) {
        TsReportTask task = requireTask(taskId);
        checkOwner(task, "仅任务创建人或管理员可取消");
        if (!ReportTaskStatusEnum.QUEUED.getCode().equals(task.getTaskStatus())
            && !ReportTaskStatusEnum.RUNNING.getCode().equals(task.getTaskStatus())) {
            throw new ServiceException("仅排队中 / 生成中的任务可以取消");
        }
        TsReportTask upd = new TsReportTask();
        upd.setTaskId(taskId);
        upd.setTaskStatus(ReportTaskStatusEnum.FAILED.getCode());
        upd.setFailReason(ReportGenerator.cancelReason());
        upd.setEndTime(new Date());
        int n = taskMapper.update(upd, Wrappers.<TsReportTask>lambdaUpdate().eq(TsReportTask::getTaskId, taskId)
            .in(TsReportTask::getTaskStatus, ReportTaskStatusEnum.QUEUED.getCode(), ReportTaskStatusEnum.RUNNING.getCode()));
        if (n == 0) {
            throw new ServiceException("任务已结束，无法取消");
        }
        todoService.cancel(TsConstants.TodoBiz.REPORT, taskId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(Long taskId) {
        TsReportTask task = requireTask(taskId);
        if (!isAdmin()) {
            throw new ServiceException("仅管理员可删除报告任务");
        }
        if (ReportTaskStatusEnum.RUNNING.getCode().equals(task.getTaskStatus())) {
            throw new ServiceException("任务正在生成中，请先取消再删除");
        }
        if (ReportTaskStatusEnum.QUEUED.getCode().equals(task.getTaskStatus())) {
            // 排队中：先置取消，避免异步线程随后把它拉起
            TsReportTask upd = new TsReportTask();
            upd.setTaskId(taskId);
            upd.setTaskStatus(ReportTaskStatusEnum.FAILED.getCode());
            upd.setFailReason(ReportGenerator.cancelReason());
            taskMapper.updateById(upd);
        }
        // 级联物理删除报告产物（ts_report 带 @TableLogic，复用 ReportGenerator.cleanup 的 JdbcTemplate 方式）
        List<TsReport> reports = reportMapper.selectList(Wrappers.<TsReport>lambdaQuery().eq(TsReport::getTaskId, taskId));
        for (TsReport r : reports) {
            generator.cleanup(r.getReportId());
        }
        todoService.cancel(TsConstants.TodoBiz.REPORT, taskId);
        taskMapper.deleteById(taskId);
    }

    @Override
    public boolean canView(TsReportTask task) {
        if (isAdmin()) {
            return true;
        }
        Long uid = LoginHelper.getUserId();
        if (Objects.equals(task.getCreateBy(), uid)) {
            return true;
        }
        if (StringUtils.isNotBlank(task.getNotifyUserIds())) {
            return Arrays.asList(task.getNotifyUserIds().split(",")).contains(String.valueOf(uid));
        }
        return false;
    }

    @Override
    public TsReportTask requireTask(Long taskId) {
        TsReportTask task = taskMapper.selectById(taskId);
        if (task == null) {
            throw new ServiceException("报告任务不存在");
        }
        return task;
    }

    // ------------------------------------------------------------------ private

    /** 事务提交后再触发异步生成（避免异步线程读不到 QUEUED 记录） */
    private void kickoff(Long taskId) {
        Long uid = LoginHelper.getUserId();
        String name = LoginHelper.getLoginUser().getNickname();
        // 操作人令牌随任务下发：异步线程据此挂载 Sa-Token 上下文，使 W6 ITsStatService 的空间范围收敛与操作人页面所见一致
        String token = StpUtil.getTokenValue();
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    generator.generateAsync(taskId, uid, name, token);
                }
            });
        } else {
            generator.generateAsync(taskId, uid, name, token);
        }
    }

    private void checkOwner(TsReportTask task, String msg) {
        if (!isAdmin() && !Objects.equals(task.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException(msg);
        }
    }

    private boolean isAdmin() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(ADMIN_ROLES::contains);
    }

    private void applySort(LambdaQueryWrapper<TsReportTask> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        boolean asc = !"desc".equalsIgnoreCase(StringUtils.defaultString(pageQuery.getIsAsc(), "desc")) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
        if (StringUtils.isNotBlank(col)) {
            switch (col) {
                case "taskNo" -> lqw.orderBy(true, asc, TsReportTask::getTaskNo);
                case "taskStatus" -> lqw.orderBy(true, asc, TsReportTask::getTaskStatus);
                case "endTime" -> lqw.orderBy(true, asc, TsReportTask::getEndTime);
                case "periodValue" -> lqw.orderBy(true, asc, TsReportTask::getPeriodValue);
                default -> lqw.orderBy(true, asc, TsReportTask::getCreateTime);
            }
            pageQuery.setOrderByColumn(null);
            pageQuery.setIsAsc(null);
        } else {
            lqw.orderByDesc(TsReportTask::getCreateTime);
        }
    }

    private Map<Long, String> spaceNames(List<Long> ids) {
        Map<Long, String> out = new HashMap<>();
        for (Long id : ids) {
            if (id != null && id > 0 && !out.containsKey(id)) {
                TsSpace s = spaceService.getEntity(id);
                if (s != null) {
                    out.put(id, s.getSpaceName());
                }
            }
        }
        return out;
    }

    private void enrich(TsReportTaskVo vo, Map<Long, String> spaceNames) {
        vo.setTemplateName(ReportTemplateRegistry.templateName(vo.getTemplateCode()));
        vo.setSpaceName(vo.getSpaceId() == null ? "全部空间" : spaceNames.getOrDefault(vo.getSpaceId(), String.valueOf(vo.getSpaceId())));
        if (StringUtils.isNotBlank(vo.getSections())) {
            vo.setSectionList(Arrays.asList(vo.getSections().split(",")));
        }
        if (vo.getCreateBy() != null) {
            vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
        }
        boolean owner = isAdmin() || Objects.equals(vo.getCreateBy(), LoginHelper.getUserId());
        int retry = vo.getRetryCount() == null ? 0 : vo.getRetryCount();
        vo.setCanRetry(owner && ReportTaskStatusEnum.FAILED.getCode().equals(vo.getTaskStatus()) && retry < MAX_RETRY);
        vo.setCanCancel(owner && (ReportTaskStatusEnum.QUEUED.getCode().equals(vo.getTaskStatus()) || ReportTaskStatusEnum.RUNNING.getCode().equals(vo.getTaskStatus())));
        if (vo.getStartTime() != null && vo.getEndTime() != null) {
            vo.setCostSeconds((vo.getEndTime().getTime() - vo.getStartTime().getTime()) / 1000);
        }
    }

    private static String statusLabel(String code) {
        for (ReportTaskStatusEnum e : ReportTaskStatusEnum.values()) {
            if (e.getCode().equals(code)) {
                return e.getLabel();
            }
        }
        return code;
    }
}
