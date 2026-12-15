package org.dromara.trustspace.space.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.DeptService;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.system.domain.vo.SysUserVo;
import org.dromara.system.service.ISysRoleService;
import org.dromara.system.service.ISysUserService;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.domain.TsSpaceMember;
import org.dromara.trustspace.space.domain.bo.TsSpaceMemberBo;
import org.dromara.trustspace.space.domain.vo.TsOpCenterOverviewVo;
import org.dromara.trustspace.space.domain.vo.TsSpaceMemberVo;
import org.dromara.trustspace.space.domain.vo.TsSpaceVo;
import org.dromara.trustspace.space.mapper.TsSpaceMemberMapper;
import org.dromara.trustspace.space.service.ITsSpaceMemberService;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.dromara.trustspace.space.service.ITsSpaceTemplateService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * 子空间成员 / 运营中心概览实现
 * <p>
 * 成员维护权限：超管 / 管理员 / 操作员 / 空间负责人 / 本空间 SPACE_ADMIN 成员。
 * SPACE_ADMIN 授 RuoYi 角色 11 的做法同 {@code TsSpaceApplyServiceImpl.grantRole}。
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsSpaceMemberServiceImpl implements ITsSpaceMemberService {

    private static final Long SPACE_ADMIN_ROLE_ID = 11L;
    private static final String ROLE_SPACE_ADMIN = "SPACE_ADMIN";
    private static final Set<String> MANAGE_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final Map<String, Integer> ROLE_WEIGHT = Map.of(ROLE_SPACE_ADMIN, 0, "OPERATOR", 1, "VIEWER", 2);

    private final TsSpaceMemberMapper memberMapper;
    private final ITsSpaceService spaceService;
    private final ITsSpaceTemplateService templateService;
    private final ISysUserService sysUserService;
    private final ISysRoleService sysRoleService;
    private final DeptService deptService;
    private final TodoService todoService;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public List<TsSpaceMemberVo> list(Long spaceId, String keyword, String memberRole) {
        TsSpace space = requireSpace(spaceId);
        spaceService.checkAccess(spaceId);
        LambdaQueryWrapper<TsSpaceMember> lqw = Wrappers.<TsSpaceMember>lambdaQuery().eq(TsSpaceMember::getSpaceId, spaceId);
        lqw.eq(StringUtils.isNotBlank(memberRole), TsSpaceMember::getMemberRole, memberRole);
        if (StringUtils.isNotBlank(keyword)) {
            String kw = StringUtils.substring(keyword.trim(), 0, 30);
            lqw.likeRight(TsSpaceMember::getUserName, kw);
        }
        List<TsSpaceMemberVo> list = memberMapper.selectVoList(lqw);
        list.forEach(v -> enrich(v, space));
        list.sort(Comparator.comparing((TsSpaceMemberVo v) -> ROLE_WEIGHT.getOrDefault(v.getMemberRole(), 9))
            .thenComparing(v -> v.getJoinTime() == null ? new Date(0) : v.getJoinTime()));
        return list;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsSpaceMemberBo bo) {
        Long spaceId = bo.getSpaceId();
        TsSpace space = requireSpace(spaceId);
        checkManage(space);
        SysUserVo user = sysUserService.selectUserById(bo.getUserId());
        if (user == null || !"0".equals(user.getStatus())) {
            throw new ServiceException("用户不存在或已停用");
        }
        boolean dup = memberMapper.exists(Wrappers.<TsSpaceMember>lambdaQuery()
            .eq(TsSpaceMember::getSpaceId, spaceId).eq(TsSpaceMember::getUserId, bo.getUserId()));
        if (dup) {
            throw new ServiceException("该用户已是本空间成员");
        }
        TsSpaceMember m = new TsSpaceMember();
        m.setSpaceId(spaceId);
        m.setUserId(user.getUserId());
        m.setUserName(user.getNickName());
        m.setPhone(user.getPhonenumber());
        m.setDeptId(user.getDeptId());
        m.setMemberRole(bo.getMemberRole());
        m.setStatus("0");
        m.setJoinTime(new Date());
        m.setRemark(StringUtils.trimToNull(bo.getRemark()));
        memberMapper.insert(m);
        if (ROLE_SPACE_ADMIN.equals(bo.getMemberRole())) {
            grantRole(user.getUserId(), SPACE_ADMIN_ROLE_ID);
        }
        return m.getMemberId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void toggle(Long memberId, boolean enable) {
        TsSpaceMember m = requireMember(memberId);
        TsSpace space = requireSpace(m.getSpaceId());
        checkManage(space);
        if (!enable && Objects.equals(m.getUserId(), space.getOwnerUserId())) {
            throw new ServiceException("空间负责人不可停用");
        }
        if (!enable && Objects.equals(m.getUserId(), LoginHelper.getUserId())) {
            throw new ServiceException("不能停用本人");
        }
        m.setStatus(enable ? "0" : "1");
        memberMapper.updateById(m);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(Long memberId) {
        TsSpaceMember m = requireMember(memberId);
        TsSpace space = requireSpace(m.getSpaceId());
        checkManage(space);
        if (Objects.equals(m.getUserId(), space.getOwnerUserId())) {
            throw new ServiceException("空间负责人不可移除");
        }
        if (Objects.equals(m.getUserId(), LoginHelper.getUserId())) {
            throw new ServiceException("不能移除本人");
        }
        memberMapper.deleteById(memberId);
    }

    @Override
    public TsOpCenterOverviewVo overview(Long spaceId) {
        TsSpace space = requireSpace(spaceId);
        spaceService.checkAccess(spaceId);
        TsOpCenterOverviewVo vo = new TsOpCenterOverviewVo();
        TsSpaceVo sv = spaceService.getById(spaceId);
        vo.setSpace(sv);
        vo.setTemplate(templateService.getByCode(StringUtils.isNotBlank(space.getTemplateCode()) ? space.getTemplateCode() : space.getIndustryCode()));
        vo.setMemberCount(count("select count(1) from ts_space_member where space_id = ? and status = '0'", spaceId));
        vo.setResourceCount(count("select count(1) from ts_shelf_item where space_id = ? and obj_type = 'RESOURCE' and shelf_status = 'ON'", spaceId));
        vo.setProductCount(count("select count(1) from ts_shelf_item where space_id = ? and obj_type = 'PRODUCT' and shelf_status = 'ON'", spaceId));
        vo.setPartnerCount(count("select count(1) from ts_partner where space_id = ? and del_flag = '0' and coop_status = 'ACTIVE'", spaceId));
        vo.setDemandCount(count("select count(1) from ts_demand where space_id = ? and del_flag = '0' and demand_status <> 'DRAFT'", spaceId));
        vo.setPendingShelfCount(count("select count(1) from ts_shelf_apply where space_id = ? and del_flag = '0' and audit_status = 'PENDING'", spaceId)
            + count("select count(1) from ts_demand_shelf where space_id = ? and audit_status = 'PENDING'", spaceId));
        vo.setPendingTodoCount(todoService.countMine(TsConstants.EndType.SPACE, spaceId));
        return vo;
    }

    // ------------------------------------------------------------------ private

    private long count(String sql, Object... args) {
        Long v = jdbcTemplate.queryForObject(sql, Long.class, args);
        return v == null ? 0L : v;
    }

    private TsSpace requireSpace(Long spaceId) {
        if (spaceId == null) {
            throw new ServiceException("请先选择空间");
        }
        TsSpace space = spaceService.getEntity(spaceId);
        if (space == null) {
            throw new ServiceException("子空间不存在");
        }
        return space;
    }

    private TsSpaceMember requireMember(Long memberId) {
        TsSpaceMember m = memberMapper.selectById(memberId);
        if (m == null) {
            throw new ServiceException("成员不存在");
        }
        return m;
    }

    /** 可维护成员：超管 / 管理员 / 操作员 / 空间负责人 / 本空间 SPACE_ADMIN */
    private void checkManage(TsSpace space) {
        if (LoginHelper.isSuperAdmin()) {
            return;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        if (roles != null && roles.stream().anyMatch(MANAGE_ROLES::contains)) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        if (Objects.equals(space.getOwnerUserId(), uid)) {
            return;
        }
        boolean admin = memberMapper.exists(Wrappers.<TsSpaceMember>lambdaQuery().eq(TsSpaceMember::getSpaceId, space.getSpaceId())
            .eq(TsSpaceMember::getUserId, uid).eq(TsSpaceMember::getMemberRole, ROLE_SPACE_ADMIN).eq(TsSpaceMember::getStatus, "0"));
        if (!admin) {
            throw new ServiceException("仅空间管理员可维护成员");
        }
    }

    private void grantRole(Long userId, Long roleId) {
        List<Long> roleIds = new ArrayList<>(sysRoleService.selectRoleListByUserId(userId));
        if (!roleIds.contains(roleId)) {
            roleIds.add(roleId);
            sysUserService.insertUserAuth(userId, roleIds.toArray(new Long[0]));
        }
    }

    private void enrich(TsSpaceMemberVo v, TsSpace space) {
        v.setPhone(MaskUtils.phone(v.getPhone()));
        v.setOwner(Objects.equals(v.getUserId(), space.getOwnerUserId()));
        if (v.getDeptId() != null) {
            try {
                v.setDeptName(deptService.selectDeptNameByIds(String.valueOf(v.getDeptId())));
            } catch (Exception ignore) {
                v.setDeptName(null);
            }
        }
    }
}
