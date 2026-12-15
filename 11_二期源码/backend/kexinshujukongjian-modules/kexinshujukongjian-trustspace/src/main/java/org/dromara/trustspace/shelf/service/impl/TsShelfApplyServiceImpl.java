package org.dromara.trustspace.shelf.service.impl;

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
import org.dromara.trustspace.common.enums.ApproveActionEnum;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.common.service.ApproveLogService;
import org.dromara.trustspace.common.service.AttachmentService;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.phase1.dto.P1ProductDTO;
import org.dromara.trustspace.phase1.dto.P1ResourceDTO;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.phase1.gateway.Phase1ResourceGateway;
import org.dromara.trustspace.shelf.domain.TsShelfApply;
import org.dromara.trustspace.shelf.domain.TsShelfItem;
import org.dromara.trustspace.shelf.domain.bo.TsShelfApplyQueryBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfAuditBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfSubmitBo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfApplyDetailVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfApplyVo;
import org.dromara.trustspace.shelf.mapper.TsShelfApplyMapper;
import org.dromara.trustspace.shelf.mapper.TsShelfItemMapper;
import org.dromara.trustspace.shelf.service.ITsShelfApplyService;
import org.dromara.trustspace.shelf.service.support.ShelfScopeSupport;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * 上下架申请实现
 * <p>
 * 状态机：submit → PENDING（日志 + 待办 + item 置 AUDITING）→ approve（item ON/OFF + 办结 + 刷新进度）/ reject（意见必填，item 回滚）/ withdraw（仅本人）。
 * 上架申请唯一入口为 P07 候选挑选（F-7 后运营资源库不再提供预置上架）。
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsShelfApplyServiceImpl implements ITsShelfApplyService {

    private static final String BIZ = TsConstants.ApproveBiz.SHELF_APPLY;
    private static final String TODO_TYPE = "SHELF_APPLY";
    private static final String ROUTE_AUDIT = "/space-admin/shelf/manage";   // F-5：P06 并入 P07，待办直达上架管理
    private static final String PENDING = "PENDING";
    private static final String APPROVED = "APPROVED";
    private static final String REJECTED = "REJECTED";
    private static final String WITHDRAWN = "WITHDRAWN";
    private static final String ON = "ON";
    private static final String OFF = "OFF";
    private static final String AUDITING = "AUDITING";
    private static final int EXPORT_LIMIT = 5000;
    private static final String ATTACH_FIELD = "PROOF";
    private static final Set<String> ATTACH_SUFFIX = Set.of(".pdf", ".jpg", ".jpeg", ".png");
    private static final Set<String> ORDER_WHITELIST = Set.of("applyTime", "auditTime", "objName");

    private final TsShelfApplyMapper applyMapper;
    private final TsShelfItemMapper itemMapper;
    private final ITsSpaceService spaceService;
    private final ShelfScopeSupport scope;
    private final BizNoService bizNoService;
    private final ApproveLogService approveLogService;
    private final AttachmentService attachmentService;
    private final TodoService todoService;
    private final UserService userService;
    private final org.dromara.common.core.service.OssService ossService;
    private final Phase1ResourceGateway resourceGateway;
    private final Phase1ProductGateway productGateway;

    // ------------------------------------------------------------------ query

    @Override
    public TableDataInfo<TsShelfApplyVo> page(TsShelfApplyQueryBo bo, PageQuery pageQuery) {
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        LambdaQueryWrapper<TsShelfApply> lqw = buildWrapper(bo);
        applyOrder(lqw, pageQuery);
        Page<TsShelfApplyVo> page = applyMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(this::enrich);
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsShelfApplyVo> listForExport(TsShelfApplyQueryBo bo) {
        // R5 统一导出守卫（台账 W5-R4-6）：超过 5000 行不静默截断，提示缩小筛选范围
        if (applyMapper.selectCount(buildWrapper(bo)) > EXPORT_LIMIT) {
            throw new ServiceException("导出结果超过 5000 行，请缩小筛选范围");
        }
        LambdaQueryWrapper<TsShelfApply> lqw = buildWrapper(bo).orderByDesc(TsShelfApply::getApplyTime);
        lqw.last("limit " + EXPORT_LIMIT);
        List<TsShelfApplyVo> list = applyMapper.selectVoList(lqw);
        list.forEach(this::enrich);
        return list;
    }

    @Override
    public TsShelfApplyDetailVo getById(Long applyId) {
        TsShelfApply apply = applyMapper.selectById(applyId);
        if (apply == null) {
            throw new ServiceException("申请单不存在");
        }
        checkOwner(apply);
        TsShelfApplyDetailVo vo = new TsShelfApplyDetailVo();
        TsShelfApplyVo brief = applyMapper.selectVoById(applyId);
        org.springframework.beans.BeanUtils.copyProperties(brief, vo);
        enrich(vo);
        vo.setLogs(approveLogService.list(BIZ, applyId));
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.SHELF_APPLY, applyId, ATTACH_FIELD));
        vo.setObjSnapshot(snapshot(apply.getObjType(), apply.getObjId()));
        boolean mine = Objects.equals(apply.getCreateBy(), LoginHelper.getUserId());
        vo.setCanAudit(PENDING.equals(apply.getAuditStatus()) && scope.isAuditor() && !mine);
        vo.setCanWithdraw(PENDING.equals(apply.getAuditStatus()) && mine);
        return vo;
    }

    // ------------------------------------------------------------------ submit

    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<Long> submit(TsShelfSubmitBo bo) {
        Long spaceId = scope.resolveSpaceId(bo.getSpaceId());
        TsSpace space = scope.requireEffectiveSpace(spaceId);
        ShelfObjTypeEnum type = ShelfObjTypeEnum.valueOf(bo.getObjType());
        boolean on = ON.equals(bo.getApplyType());
        List<Long> objIds = bo.getObjIds().stream().distinct().toList();
        List<Long> ossIds = checkAttachments(bo.getOssIds());
        List<Long> result = new ArrayList<>(objIds.size());
        for (Long objId : objIds) {
            Long applyId = submitOne(space, type, objId, on, bo.getShelfDesc());
            // 证明材料：批量提交时每张申请单各自绑定一份（ts_attachment biz=SHELF_APPLY/PROOF）
            if (!ossIds.isEmpty()) {
                attachmentService.replace(TsConstants.AttachBiz.SHELF_APPLY, applyId, ATTACH_FIELD, ossIds);
            }
            result.add(applyId);
        }
        return result;
    }

    /** 证明材料校验：≤5、去重、仅 pdf/jpg/png（按 sys_oss 后缀） */
    private List<Long> checkAttachments(List<Long> ossIds) {
        if (ossIds == null || ossIds.isEmpty()) {
            return List.of();
        }
        List<Long> ids = ossIds.stream().filter(Objects::nonNull).distinct().toList();
        if (ids.size() > 5) {
            throw new ServiceException("证明材料最多 5 个");
        }
        List<org.dromara.common.core.domain.dto.OssDTO> oss = ossService.selectByIds(
            ids.stream().map(String::valueOf).collect(java.util.stream.Collectors.joining(",")));
        if (oss == null || oss.size() != ids.size()) {
            throw new ServiceException("证明材料文件不存在或已删除");
        }
        for (org.dromara.common.core.domain.dto.OssDTO o : oss) {
            String suffix = StringUtils.lowerCase(StringUtils.defaultString(o.getFileSuffix()));
            if (!ATTACH_SUFFIX.contains(suffix)) {
                throw new ServiceException("证明材料仅支持 pdf / jpg / png：" + o.getOriginalName());
            }
        }
        return ids;
    }

    private Long submitOne(TsSpace space, ShelfObjTypeEnum type, Long objId, boolean on, String shelfDesc) {
        Long spaceId = space.getSpaceId();
        // 1) 一期对象快照
        TsShelfApply apply = new TsShelfApply();
        apply.setSpaceId(spaceId);
        apply.setObjType(type.getCode());
        apply.setObjId(objId);
        fillSnapshot(apply, type, objId);
        scope.checkSubject(apply.getSubjectId());

        // 2) 状态校验
        TsShelfItem item = itemMapper.selectOne(Wrappers.<TsShelfItem>lambdaQuery()
            .eq(TsShelfItem::getSpaceId, spaceId).eq(TsShelfItem::getObjType, type.getCode()).eq(TsShelfItem::getObjId, objId));
        String cur = item == null ? null : item.getShelfStatus();
        if (AUDITING.equals(cur) || applyMapper.exists(Wrappers.<TsShelfApply>lambdaQuery()
            .eq(TsShelfApply::getSpaceId, spaceId).eq(TsShelfApply::getObjType, type.getCode())
            .eq(TsShelfApply::getObjId, objId).eq(TsShelfApply::getAuditStatus, PENDING))) {
            throw new ServiceException(type.getLabel() + "「" + apply.getObjName() + "」已有待审批的申请");
        }
        if (on && ON.equals(cur)) {
            throw new ServiceException(type.getLabel() + "「" + apply.getObjName() + "」已在本空间上架");
        }
        if (!on && !ON.equals(cur)) {
            throw new ServiceException(type.getLabel() + "「" + apply.getObjName() + "」当前不在架，无需下架");
        }

        // 3) 申请单
        String prefix = type == ShelfObjTypeEnum.PRODUCT ? TsConstants.SeqKey.SHELF_PRODUCT : TsConstants.SeqKey.SHELF_RESOURCE;
        apply.setApplyNo(bizNoService.nextDaily(prefix));
        apply.setApplyType(on ? ON : OFF);
        apply.setShelfDesc(StringUtils.substring(StringUtils.trimToNull(shelfDesc), 0, 300));
        apply.setApplicantId(LoginHelper.getUserId());
        apply.setApplicantName(LoginHelper.getLoginUser().getNickname());
        apply.setApplicantPhone(userService.selectPhonenumberById(LoginHelper.getUserId()));
        apply.setAuditStatus(PENDING);
        apply.setApplyTime(new Date());
        applyMapper.insert(apply);

        // 4) 在架记录：上架 → AUDITING；下架 → 保持 ON（审批通过后置 OFF），仅更新 last_apply_id
        if (item == null) {
            item = new TsShelfItem();
            item.setSpaceId(spaceId);
            item.setObjType(type.getCode());
            item.setObjId(objId);
        }
        item.setObjCode(apply.getObjCode());
        item.setObjName(apply.getObjName());
        item.setSubjectId(apply.getSubjectId());
        item.setSubjectName(apply.getSubjectName());
        item.setProductVersion(apply.getProductVersion());
        item.setLastApplyId(apply.getApplyId());
        if (on) {
            item.setShelfDesc(apply.getShelfDesc());
            item.setShelfStatus(AUDITING);
        }
        if (item.getItemId() == null) {
            itemMapper.insert(item);
        } else {
            itemMapper.updateById(item);
        }

        // 5) 日志 + 待办
        approveLogService.record(BIZ, apply.getApplyId(), "提交申请", ApproveActionEnum.SUBMIT, null, PENDING, null);
        todoService.createForRole(TsConstants.EndType.SPACE, spaceId, TODO_TYPE,
            type.getLabel() + "「" + apply.getObjName() + "」" + (on ? "上架" : "下架") + "申请待审批",
            BIZ, apply.getApplyId(), apply.getApplyNo(), ROUTE_AUDIT + "?applyId=" + apply.getApplyId(),
            "ts:shelfAudit:approve", "ts_admin", LoginHelper.getUserId());
        return apply.getApplyId();
    }

    // ------------------------------------------------------------------ audit

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void approve(TsShelfAuditBo bo) {
        if (bo.getApplyId() == null) {
            throw new ServiceException("请选择申请单");
        }
        approveOne(bo.getApplyId(), bo.getRemark());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int batchApprove(TsShelfAuditBo bo) {
        List<Long> ids = new ArrayList<>();
        if (bo.getApplyIds() != null) {
            ids.addAll(bo.getApplyIds());
        }
        if (bo.getApplyId() != null && !ids.contains(bo.getApplyId())) {
            ids.add(bo.getApplyId());
        }
        if (ids.isEmpty()) {
            throw new ServiceException("请选择申请单");
        }
        Set<Long> touchedSpaces = new HashSet<>();
        for (Long id : ids) {
            touchedSpaces.add(approveOne(id, bo.getRemark()));
        }
        return ids.size();
    }

    /** 返回空间 ID */
    private Long approveOne(Long applyId, String remark) {
        TsShelfApply apply = requirePending(applyId);
        if (Objects.equals(apply.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("申请单 " + apply.getApplyNo() + "：提交人与审核人不得为同一账号");
        }
        boolean on = ON.equals(apply.getApplyType());
        Date now = new Date();
        apply.setAuditStatus(APPROVED);
        apply.setAuditUserId(LoginHelper.getUserId());
        apply.setAuditUserName(LoginHelper.getLoginUser().getNickname());
        apply.setAuditTime(now);
        apply.setAuditRemark(StringUtils.isBlank(remark) ? (on ? "同意上架" : "同意下架") : StringUtils.substring(remark, 0, 500));
        applyMapper.updateById(apply);

        TsShelfItem item = loadOrNewItem(apply);
        item.setLastApplyId(apply.getApplyId());
        if (on) {
            item.setShelfStatus(ON);
            item.setShelfTime(now);
            item.setOffTime(null);
            item.setShelfUserId(LoginHelper.getUserId());
            item.setShelfUserName(LoginHelper.getLoginUser().getNickname());
            item.setShelfDesc(StringUtils.isNotBlank(apply.getShelfDesc()) ? apply.getShelfDesc() : item.getShelfDesc());
        } else {
            item.setShelfStatus(OFF);
            item.setOffTime(now);
        }
        saveItem(item);

        approveLogService.record(BIZ, applyId, "空间审批", ApproveActionEnum.APPROVE, PENDING, APPROVED, apply.getAuditRemark());
        if (!on) {
            approveLogService.record(BIZ, applyId, "执行下架", ApproveActionEnum.OFFLINE, ON, OFF, null);
        }
        todoService.done(BIZ, applyId);
        spaceService.refreshShelfProgress(apply.getSpaceId());
        return apply.getSpaceId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void reject(TsShelfAuditBo bo) {
        if (bo.getApplyId() == null) {
            throw new ServiceException("请选择申请单");
        }
        if (StringUtils.isBlank(bo.getRemark())) {
            throw new ServiceException("驳回时审批意见必填");
        }
        TsShelfApply apply = requirePending(bo.getApplyId());
        if (Objects.equals(apply.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("提交人与审核人不得为同一账号");
        }
        apply.setAuditStatus(REJECTED);
        apply.setAuditUserId(LoginHelper.getUserId());
        apply.setAuditUserName(LoginHelper.getLoginUser().getNickname());
        apply.setAuditTime(new Date());
        apply.setAuditRemark(StringUtils.substring(bo.getRemark().trim(), 0, 500));
        applyMapper.updateById(apply);
        rollbackItem(apply);
        approveLogService.record(BIZ, apply.getApplyId(), "空间审批", ApproveActionEnum.REJECT, PENDING, REJECTED, apply.getAuditRemark());
        todoService.done(BIZ, apply.getApplyId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void withdraw(Long applyId) {
        TsShelfApply apply = requirePending(applyId);
        if (!Objects.equals(apply.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("仅本人可撤回");
        }
        apply.setAuditStatus(WITHDRAWN);
        applyMapper.updateById(apply);
        rollbackItem(apply);
        approveLogService.record(BIZ, applyId, "提交申请", ApproveActionEnum.WITHDRAW, PENDING, WITHDRAWN, null);
        todoService.cancel(BIZ, applyId);
    }

    // ------------------------------------------------------------------ private

    /** 驳回 / 撤回：上架申请 → 在架记录恢复（从未上架过的记录删除，否则置 OFF）；下架申请 → 保持 ON */
    private void rollbackItem(TsShelfApply apply) {
        TsShelfItem item = itemMapper.selectOne(Wrappers.<TsShelfItem>lambdaQuery()
            .eq(TsShelfItem::getSpaceId, apply.getSpaceId()).eq(TsShelfItem::getObjType, apply.getObjType())
            .eq(TsShelfItem::getObjId, apply.getObjId()));
        if (item == null) {
            return;
        }
        if (ON.equals(apply.getApplyType()) && AUDITING.equals(item.getShelfStatus())) {
            if (item.getShelfTime() == null) {
                itemMapper.deleteById(item.getItemId());
            } else {
                item.setShelfStatus(OFF);
                itemMapper.updateById(item);
            }
        }
    }

    private TsShelfItem loadOrNewItem(TsShelfApply apply) {
        TsShelfItem item = itemMapper.selectOne(Wrappers.<TsShelfItem>lambdaQuery()
            .eq(TsShelfItem::getSpaceId, apply.getSpaceId()).eq(TsShelfItem::getObjType, apply.getObjType())
            .eq(TsShelfItem::getObjId, apply.getObjId()));
        if (item == null) {
            item = new TsShelfItem();
            item.setSpaceId(apply.getSpaceId());
            item.setObjType(apply.getObjType());
            item.setObjId(apply.getObjId());
            item.setObjCode(apply.getObjCode());
            item.setObjName(apply.getObjName());
            item.setSubjectId(apply.getSubjectId());
            item.setSubjectName(apply.getSubjectName());
            item.setProductVersion(apply.getProductVersion());
            item.setShelfDesc(apply.getShelfDesc());
        }
        return item;
    }

    private void saveItem(TsShelfItem item) {
        if (item.getItemId() == null) {
            itemMapper.insert(item);
        } else {
            itemMapper.updateById(item);
        }
    }

    private TsShelfApply requirePending(Long applyId) {
        TsShelfApply apply = applyMapper.selectById(applyId);
        if (apply == null) {
            throw new ServiceException("申请单不存在");
        }
        if (!PENDING.equals(apply.getAuditStatus())) {
            throw new ServiceException("申请单 " + apply.getApplyNo() + " 非待审批状态");
        }
        return apply;
    }

    private void checkOwner(TsShelfApply apply) {
        if (scope.isAuditor()) {
            return;
        }
        Long subject = scope.subjectScope();
        if (subject != null) {
            if (!subject.equals(apply.getSubjectId())) {
                throw new ServiceException("仅可查看本主体的申请");
            }
            return;
        }
        spaceService.checkAccess(apply.getSpaceId());
    }

    private void fillSnapshot(TsShelfApply apply, ShelfObjTypeEnum type, Long objId) {
        if (type == ShelfObjTypeEnum.PRODUCT) {
            P1ProductDTO p = productGateway.getById(objId);
            if (p == null) {
                throw new ServiceException("产品 " + objId + " 不存在或未在一期上架");
            }
            apply.setObjCode(p.getProductCode());
            apply.setObjName(p.getProductName());
            apply.setObjCategory(StringUtils.substring(p.getProductType(), 0, 100));
            apply.setSourceDept(p.getSubjectName());
            apply.setSubjectId(p.getSubjectId());
            apply.setSubjectName(p.getSubjectName());
            apply.setProductVersion(p.getVersion());
        } else if (type == ShelfObjTypeEnum.RESOURCE) {
            P1ResourceDTO r = resourceGateway.getById(objId);
            if (r == null) {
                throw new ServiceException("资源 " + objId + " 不存在或未在一期上架");
            }
            apply.setObjCode(r.getResourceCode());
            apply.setObjName(r.getResourceName());
            String cat = StringUtils.isNotBlank(r.getCategoryL2()) ? r.getCategoryL1() + "/" + r.getCategoryL2() : r.getCategoryL1();
            apply.setObjCategory(StringUtils.substring(cat, 0, 100));
            apply.setSourceDept(r.getSourceDept());
            apply.setSubjectId(r.getSubjectId());
            apply.setSubjectName(r.getSubjectName());
        } else {
            throw new ServiceException("对象类型仅支持 RESOURCE / PRODUCT");
        }
    }

    private Object snapshot(String objType, Long objId) {
        try {
            return ShelfObjTypeEnum.PRODUCT.getCode().equals(objType) ? productGateway.getById(objId) : resourceGateway.getById(objId);
        } catch (Exception e) {
            return null;
        }
    }

    private LambdaQueryWrapper<TsShelfApply> buildWrapper(TsShelfApplyQueryBo bo) {
        LambdaQueryWrapper<TsShelfApply> lqw = Wrappers.lambdaQuery();
        Long spaceId = scope.resolveSpaceId(bo == null ? null : bo.getSpaceId());
        lqw.eq(spaceId != null, TsShelfApply::getSpaceId, spaceId);
        if (bo != null) {
            lqw.eq(StringUtils.isNotBlank(bo.getObjType()), TsShelfApply::getObjType, bo.getObjType());
            lqw.eq(StringUtils.isNotBlank(bo.getApplyType()), TsShelfApply::getApplyType, bo.getApplyType());
            lqw.in(bo.getAuditStatusList() != null && !bo.getAuditStatusList().isEmpty(), TsShelfApply::getAuditStatus, bo.getAuditStatusList());
            lqw.eq(bo.getSubjectId() != null, TsShelfApply::getSubjectId, bo.getSubjectId());
            lqw.ge(bo.getApplyFrom() != null, TsShelfApply::getApplyTime, bo.getApplyFrom());
            if (bo.getApplyTo() != null) {
                Calendar c = Calendar.getInstance();
                c.setTime(bo.getApplyTo());
                c.add(Calendar.DAY_OF_MONTH, 1);
                lqw.lt(TsShelfApply::getApplyTime, c.getTime());
            }
            if (StringUtils.isNotBlank(bo.getKeyword())) {
                String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
                lqw.and(w -> w.likeRight(TsShelfApply::getObjName, kw).or().likeRight(TsShelfApply::getObjCode, kw)
                    .or().likeRight(TsShelfApply::getApplyNo, kw));
            }
            if (Boolean.TRUE.equals(bo.getMineOnly())) {
                lqw.eq(TsShelfApply::getCreateBy, LoginHelper.getUserId());
            }
        }
        // 数据权限
        Long subject = scope.subjectScope();
        if (subject != null) {
            lqw.eq(TsShelfApply::getSubjectId, subject);
        } else if (!scope.isAuditor()) {
            List<Long> spaceIds = spaceService.listMine().stream().map(s -> s.getSpaceId()).toList();
            if (spaceIds.isEmpty()) {
                lqw.eq(TsShelfApply::getCreateBy, LoginHelper.getUserId());
            } else {
                Long uid = LoginHelper.getUserId();
                lqw.and(w -> w.in(TsShelfApply::getSpaceId, spaceIds).or().eq(TsShelfApply::getCreateBy, uid));
            }
        }
        return lqw;
    }

    private void applyOrder(LambdaQueryWrapper<TsShelfApply> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.contains(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "auditTime" -> lqw.orderBy(true, asc, TsShelfApply::getAuditTime);
                case "objName" -> lqw.orderBy(true, asc, TsShelfApply::getObjName);
                default -> lqw.orderBy(true, asc, TsShelfApply::getApplyTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            // 待审批优先，再按申请时间倒序
            lqw.last("order by case when audit_status = 'PENDING' then 0 else 1 end, apply_time desc");
            pageQuery.setOrderByColumn(null);
        }
    }

    private void enrich(TsShelfApplyVo vo) {
        vo.setApplicantPhone(MaskUtils.phone(vo.getApplicantPhone()));
    }
}
