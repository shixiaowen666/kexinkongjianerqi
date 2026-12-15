package org.dromara.trustspace.space.service.impl;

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
import org.dromara.system.service.ISysRoleService;
import org.dromara.system.service.ISysUserService;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.*;
import org.dromara.trustspace.common.service.ApproveLogService;
import org.dromara.trustspace.common.service.AttachmentService;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.phase1.gateway.Phase1UserGateway;
import org.dromara.trustspace.space.domain.*;
import org.dromara.trustspace.space.domain.bo.TsSpaceApplyBo;
import org.dromara.trustspace.space.domain.bo.TsSpaceApplyQueryBo;
import org.dromara.trustspace.space.domain.bo.TsSpaceAuditBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceApplyVo;
import org.dromara.trustspace.space.domain.vo.TsSpaceTemplateVo;
import org.dromara.trustspace.space.mapper.*;
import org.dromara.trustspace.space.service.ITsSpaceApplyService;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.dromara.trustspace.space.service.ITsSpaceTemplateService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * 子空间创建申请实现（黄金样板：状态机 + 流转日志 + 待办 + 附件 + 同事务开通）
 * <p>
 * 版本：v2.0.1  创建：AI研发  日期：2026-12-11
 * 修改记录：2026-12-13 v2.0.1 F-1 提交申请后待办同时派给部门负责人（ts_dept_leader，只读跟踪）
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsSpaceApplyServiceImpl implements ITsSpaceApplyService {

    private static final String BIZ = TsConstants.ApproveBiz.SPACE_APPLY;
    private static final String ATTACH_FIELD = "plan";
    private static final String ROUTE_AUDIT = "/space-admin/space/apply";
    /** 空间管理员角色 key（审批通过后授予负责人；角色由 04_menu_role.sql 预置 ts_admin，空间级管理员以成员表 SPACE_ADMIN 体现） */
    private static final Long SPACE_ADMIN_ROLE_ID = 11L;
    private static final Set<String> AUDITOR_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");

    private final TsSpaceApplyMapper applyMapper;
    private final TsSpaceMapper spaceMapper;
    private final TsSpacePortalConfigMapper portalConfigMapper;
    private final TsSpaceMemberMapper memberMapper;
    private final ITsSpaceService spaceService;
    private final ITsSpaceTemplateService templateService;
    private final BizNoService bizNoService;
    private final AttachmentService attachmentService;
    private final ApproveLogService approveLogService;
    private final TodoService todoService;
    private final Phase1UserGateway userGateway;
    private final UserService userService;
    private final ISysUserService sysUserService;
    private final ISysRoleService sysRoleService;

    @Override
    public TableDataInfo<TsSpaceApplyVo> page(TsSpaceApplyQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsSpaceApply> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.likeRight(TsSpaceApply::getSpaceName, kw).or().likeRight(TsSpaceApply::getSpaceCode, kw.toUpperCase())
                .or().likeRight(TsSpaceApply::getApplyNo, kw));
        }
        lqw.in(bo.getIndustryCodes() != null && !bo.getIndustryCodes().isEmpty(), TsSpaceApply::getIndustryCode, bo.getIndustryCodes());
        lqw.in(bo.getApplyStatusList() != null && !bo.getApplyStatusList().isEmpty(), TsSpaceApply::getApplyStatus, bo.getApplyStatusList());
        lqw.ge(bo.getApplyTimeFrom() != null, TsSpaceApply::getSubmitTime, bo.getApplyTimeFrom());
        lqw.le(bo.getApplyTimeTo() != null, TsSpaceApply::getSubmitTime, bo.getApplyTimeTo());
        if (!isAuditor() || Boolean.TRUE.equals(bo.getMineOnly())) {
            lqw.eq(TsSpaceApply::getCreateBy, LoginHelper.getUserId());
        }
        lqw.orderByDesc(TsSpaceApply::getCreateTime);
        Page<TsSpaceApplyVo> page = applyMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(this::enrichBrief);
        return TableDataInfo.build(page);
    }

    @Override
    public TsSpaceApplyVo getById(Long applyId) {
        TsSpaceApplyVo vo = applyMapper.selectVoById(applyId);
        if (vo == null) {
            throw new ServiceException("申请单不存在");
        }
        if (!isAuditor() && !Objects.equals(vo.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("仅可查看本人提交的申请");
        }
        enrichBrief(vo);
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.SPACE_APPLY, applyId, ATTACH_FIELD));
        vo.setLogs(approveLogService.list(BIZ, applyId));
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long saveDraft(TsSpaceApplyBo bo) {
        TsSpaceApply entity = loadOrNew(bo);
        if (entity.getApplyId() != null && !SpaceApplyStatusEnum.DRAFT.getCode().equals(entity.getApplyStatus())
            && !SpaceApplyStatusEnum.REJECTED.getCode().equals(entity.getApplyStatus())) {
            throw new ServiceException("当前状态不允许保存草稿");
        }
        entity.setApplyStatus(SpaceApplyStatusEnum.DRAFT.getCode());
        entity.setCurrentStep(1);
        persist(entity, bo);
        approveLogService.record(BIZ, entity.getApplyId(), "提交申请", ApproveActionEnum.SAVE_DRAFT, null, entity.getApplyStatus(), null);
        return entity.getApplyId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long submit(TsSpaceApplyBo bo) {
        TsSpaceApply entity = loadOrNew(bo);
        String from = entity.getApplyStatus();
        if (entity.getApplyId() != null && !(SpaceApplyStatusEnum.DRAFT.getCode().equals(from)
            || SpaceApplyStatusEnum.REJECTED.getCode().equals(from) || SpaceApplyStatusEnum.WITHDRAWN.getCode().equals(from))) {
            throw new ServiceException("当前状态不允许提交");
        }
        validateForSubmit(bo, entity.getApplyId());
        entity.setApplyStatus(SpaceApplyStatusEnum.PENDING.getCode());
        entity.setCurrentStep(2);
        entity.setSubmitTime(new Date());
        entity.setAuditRemark(null);
        persist(entity, bo);
        approveLogService.record(BIZ, entity.getApplyId(), "提交申请", ApproveActionEnum.SUBMIT, from, entity.getApplyStatus(), null);
        String todoTitle = "子空间「" + entity.getSpaceName() + "」创建申请待审核";
        todoService.createForRole(TsConstants.EndType.SPACE, null, "SPACE_APPLY", todoTitle, BIZ, entity.getApplyId(),
            entity.getApplyNo(), ROUTE_AUDIT, "ts:spaceApply:approve", "ts_admin", LoginHelper.getUserId());
        // F-1（Q-F1）：同时派给部门负责人（账号 ts_leader → 角色 ts_dept_leader），权限码用 detail 以便「去办理」可进入跟踪；
        // done()/cancel() 按 bizType+bizId 关闭，两条待办随审批一并收口
        todoService.createForRole(TsConstants.EndType.SPACE, null, "SPACE_APPLY", todoTitle, BIZ, entity.getApplyId(),
            entity.getApplyNo(), ROUTE_AUDIT, "ts:spaceApply:detail", "ts_dept_leader", LoginHelper.getUserId());
        return entity.getApplyId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void approve(TsSpaceAuditBo bo) {
        TsSpaceApply apply = requirePending(bo.getApplyId());
        if (Objects.equals(apply.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("提交人与审核人不得为同一账号");
        }
        if (spaceService.existsName(apply.getSpaceName(), apply.getSpaceId())) {
            throw new ServiceException("空间名称已存在");
        }
        if (spaceService.existsCode(apply.getSpaceCode(), apply.getSpaceId())) {
            throw new ServiceException("空间编码已存在");
        }
        // 1) 审核通过
        apply.setApplyStatus(SpaceApplyStatusEnum.APPROVED.getCode());
        apply.setAuditUserId(LoginHelper.getUserId());
        apply.setAuditUserName(LoginHelper.getLoginUser().getNickname());
        apply.setAuditTime(new Date());
        apply.setAuditRemark(bo.getOpinion());
        approveLogService.record(BIZ, apply.getApplyId(), "平台审核", ApproveActionEnum.APPROVE,
            SpaceApplyStatusEnum.PENDING.getCode(), apply.getApplyStatus(), bo.getOpinion());

        // 2) 创建子空间（已生效）
        TsSpaceTemplateVo tpl = StringUtils.isNotBlank(apply.getTemplateCode()) ? templateService.getByCode(apply.getTemplateCode())
            : templateService.getByCode(apply.getIndustryCode());
        TsSpace space = new TsSpace();
        space.setSpaceName(apply.getSpaceName());
        space.setSpaceCode(apply.getSpaceCode());
        space.setIndustryCode(apply.getIndustryCode());
        space.setTemplateCode(tpl == null ? apply.getIndustryCode() : tpl.getTemplateCode());
        space.setOwnerUserId(apply.getOwnerUserId());
        space.setOwnerName(apply.getOwnerName());
        space.setOwnerPhone(apply.getOwnerPhone());
        space.setOperatorSubject(apply.getOperatorSubject());
        space.setIntro(apply.getIntro());
        space.setPositioning(apply.getPositioning());
        space.setThemeColor(StringUtils.isNotBlank(apply.getThemeColor()) ? apply.getThemeColor()
            : (tpl != null ? tpl.getThemeColor() : IndustryEnum.of(apply.getIndustryCode()).getDefaultColor()));
        space.setStatus(SpaceStatusEnum.EFFECTIVE.getCode());
        space.setApproveStatus(ApproveStatusEnum.APPROVED.getCode());
        space.setPortalUrl(TsConstants.PORTAL_PATH_PREFIX + apply.getSpaceCode().toLowerCase() + "/home");
        space.setProgressPortal("1");
        space.setProgressCenter("1");
        space.setProgressShelf("0");
        space.setEffectiveTime(new Date());
        space.setCreateBy(apply.getCreateBy());
        space.setCreateDept(apply.getCreateDept());
        spaceMapper.insert(space);
        apply.setSpaceId(space.getSpaceId());

        // 3) 开通门户：门户配置（模板带入标题 / 配色 / 栏目）
        TsSpacePortalConfig cfg = new TsSpacePortalConfig();
        cfg.setSpaceId(space.getSpaceId());
        cfg.setPortalTitle(StringUtils.isNotBlank(apply.getPortalTitle()) ? apply.getPortalTitle() : apply.getSpaceName());
        cfg.setThemeColor(space.getThemeColor());
        cfg.setIntro(apply.getIntro());
        cfg.setColumnsJson(tpl == null ? null : tpl.getDefaultColumns());
        cfg.setPublishTime(new Date());
        portalConfigMapper.insert(cfg);
        apply.setCurrentStep(3);
        approveLogService.record(BIZ, apply.getApplyId(), "开通门户", ApproveActionEnum.OPEN_PORTAL, null, null, "门户地址：" + space.getPortalUrl());

        // 4) 开通运营中心：负责人为空间管理员成员 + 授予管理员角色
        TsSpaceMember m = new TsSpaceMember();
        m.setSpaceId(space.getSpaceId());
        m.setUserId(apply.getOwnerUserId());
        m.setUserName(apply.getOwnerName());
        m.setPhone(apply.getOwnerPhone());
        m.setMemberRole("SPACE_ADMIN");
        m.setStatus("0");
        m.setJoinTime(new Date());
        memberMapper.insert(m);
        grantRole(apply.getOwnerUserId(), SPACE_ADMIN_ROLE_ID);
        apply.setCurrentStep(4);
        approveLogService.record(BIZ, apply.getApplyId(), "开通运营中心", ApproveActionEnum.OPEN_CENTER, null, null,
            "空间管理员：" + apply.getOwnerName());

        applyMapper.updateById(apply);
        todoService.done(BIZ, apply.getApplyId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void reject(TsSpaceAuditBo bo) {
        if (StringUtils.isBlank(bo.getOpinion())) {
            throw new ServiceException("驳回时审核意见必填");
        }
        TsSpaceApply apply = requirePending(bo.getApplyId());
        apply.setApplyStatus(SpaceApplyStatusEnum.REJECTED.getCode());
        apply.setCurrentStep(1);
        apply.setAuditUserId(LoginHelper.getUserId());
        apply.setAuditUserName(LoginHelper.getLoginUser().getNickname());
        apply.setAuditTime(new Date());
        apply.setAuditRemark(bo.getOpinion());
        applyMapper.updateById(apply);
        approveLogService.record(BIZ, apply.getApplyId(), "平台审核", ApproveActionEnum.REJECT,
            SpaceApplyStatusEnum.PENDING.getCode(), apply.getApplyStatus(), bo.getOpinion());
        todoService.done(BIZ, apply.getApplyId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void withdraw(Long applyId) {
        TsSpaceApply apply = requirePending(applyId);
        if (!Objects.equals(apply.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("仅本人可撤回");
        }
        apply.setApplyStatus(SpaceApplyStatusEnum.WITHDRAWN.getCode());
        apply.setCurrentStep(1);
        applyMapper.updateById(apply);
        approveLogService.record(BIZ, applyId, "提交申请", ApproveActionEnum.WITHDRAW, SpaceApplyStatusEnum.PENDING.getCode(), apply.getApplyStatus(), null);
        todoService.cancel(BIZ, applyId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void removeDraft(Long applyId) {
        TsSpaceApply apply = applyMapper.selectById(applyId);
        if (apply == null) {
            throw new ServiceException("申请单不存在");
        }
        if (!Objects.equals(apply.getCreateBy(), LoginHelper.getUserId()) && !isAuditor()) {
            throw new ServiceException("仅本人可删除");
        }
        if (!SpaceApplyStatusEnum.DRAFT.getCode().equals(apply.getApplyStatus())
            && !SpaceApplyStatusEnum.WITHDRAWN.getCode().equals(apply.getApplyStatus())) {
            throw new ServiceException("仅草稿或已撤回的申请可删除");
        }
        applyMapper.deleteById(applyId);
        attachmentService.removeByBiz(TsConstants.AttachBiz.SPACE_APPLY, applyId);
    }

    // ------------------------------------------------------------------ private

    private TsSpaceApply loadOrNew(TsSpaceApplyBo bo) {
        if (bo.getApplyId() == null) {
            TsSpaceApply e = new TsSpaceApply();
            e.setApplyNo(bizNoService.nextDaily(TsConstants.SeqKey.SPACE_APPLY));
            return e;
        }
        TsSpaceApply e = applyMapper.selectById(bo.getApplyId());
        if (e == null) {
            throw new ServiceException("申请单不存在");
        }
        if (!Objects.equals(e.getCreateBy(), LoginHelper.getUserId()) && !isAuditor()) {
            throw new ServiceException("仅本人可编辑");
        }
        return e;
    }

    private void persist(TsSpaceApply entity, TsSpaceApplyBo bo) {
        boolean isNew = entity.getApplyId() == null;
        String applyNo = entity.getApplyNo();
        String status = entity.getApplyStatus();
        Integer step = entity.getCurrentStep();
        Date submitTime = entity.getSubmitTime();
        MapstructUtils.convert(bo, entity);
        entity.setApplyNo(applyNo);
        entity.setApplyStatus(status);
        entity.setCurrentStep(step);
        entity.setSubmitTime(submitTime);
        if (StringUtils.isNotBlank(entity.getSpaceCode())) {
            entity.setSpaceCode(entity.getSpaceCode().toUpperCase());
        }
        if (entity.getOwnerUserId() != null && StringUtils.isBlank(entity.getOwnerName())) {
            entity.setOwnerName(userService.selectNicknameById(entity.getOwnerUserId()));
        }
        if (isNew) {
            applyMapper.insert(entity);
        } else {
            applyMapper.updateById(entity);
        }
        if (bo.getAttachmentOssIds() != null) {
            attachmentService.replace(TsConstants.AttachBiz.SPACE_APPLY, entity.getApplyId(), ATTACH_FIELD, bo.getAttachmentOssIds());
        }
    }

    private void validateForSubmit(TsSpaceApplyBo bo, Long applyId) {
        if (!IndustryEnum.isValid(bo.getIndustryCode())) {
            throw new ServiceException("所属行业不合法");
        }
        if (spaceService.existsName(bo.getSpaceName(), null)) {
            throw new ServiceException("空间名称已存在");
        }
        if (spaceService.existsCode(bo.getSpaceCode().toUpperCase(), null)) {
            throw new ServiceException("空间编码已存在");
        }
        // 其他待审批 / 已通过的申请不得占用同名 / 同编码
        boolean dup = applyMapper.exists(Wrappers.<TsSpaceApply>lambdaQuery()
            .in(TsSpaceApply::getApplyStatus, SpaceApplyStatusEnum.PENDING.getCode(), SpaceApplyStatusEnum.APPROVED.getCode())
            .ne(applyId != null, TsSpaceApply::getApplyId, applyId)
            .and(w -> w.eq(TsSpaceApply::getSpaceName, bo.getSpaceName()).or().eq(TsSpaceApply::getSpaceCode, bo.getSpaceCode().toUpperCase())));
        if (dup) {
            throw new ServiceException("空间名称或编码已被其他申请占用");
        }
        if (!userGateway.exists(bo.getOwnerUserId())) {
            throw new ServiceException("空间负责人须为一期已注册用户");
        }
    }

    private TsSpaceApply requirePending(Long applyId) {
        TsSpaceApply apply = applyMapper.selectById(applyId);
        if (apply == null) {
            throw new ServiceException("申请单不存在");
        }
        if (!SpaceApplyStatusEnum.PENDING.getCode().equals(apply.getApplyStatus())) {
            throw new ServiceException("仅待审批状态可操作");
        }
        return apply;
    }

    private void grantRole(Long userId, Long roleId) {
        List<Long> roleIds = new ArrayList<>(sysRoleService.selectRoleListByUserId(userId));
        if (!roleIds.contains(roleId)) {
            roleIds.add(roleId);
            sysUserService.insertUserAuth(userId, roleIds.toArray(new Long[0]));
        }
    }

    private boolean isAuditor() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(AUDITOR_ROLES::contains);
    }

    private void enrichBrief(TsSpaceApplyVo vo) {
        vo.setIndustryName(IndustryEnum.labelOf(vo.getIndustryCode()));
        if (vo.getCreateBy() != null) {
            vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
        }
        boolean mine = Objects.equals(vo.getCreateBy(), LoginHelper.getUserId());
        vo.setCanWithdraw(mine && SpaceApplyStatusEnum.PENDING.getCode().equals(vo.getApplyStatus()));
        vo.setCanEdit(mine && (SpaceApplyStatusEnum.DRAFT.getCode().equals(vo.getApplyStatus())
            || SpaceApplyStatusEnum.REJECTED.getCode().equals(vo.getApplyStatus())
            || SpaceApplyStatusEnum.WITHDRAWN.getCode().equals(vo.getApplyStatus())));
    }
}
