package org.dromara.trustspace.shelf.service.support;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.enums.SpaceStatusEnum;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.phase1.gateway.Phase1SubjectGateway;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;

/**
 * 上架模块公共数据权限：
 * <ul>
 *   <li>管理员 / 操作员（角色 11/12）：全量；</li>
 *   <li>客户经理 / 部门负责人（13/14）：有访问权的空间内全量（空间级由 {@link ITsSpaceService#checkAccess}）；</li>
 *   <li>卖方 / 服务商（15/16）：仅本主体对象（主体经 {@link Phase1SubjectGateway#currentUserSubjectId}）。</li>
 * </ul>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class ShelfScopeSupport {

    /** 可审批上下架的角色 */
    public static final Set<String> AUDITOR_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");
    /** 仅能看本主体对象的角色 */
    public static final Set<String> SUBJECT_ROLES = Set.of("ts_seller", "ts_service_provider");

    private final ITsSpaceService spaceService;
    private final Phase1SubjectGateway subjectGateway;
    private final JdbcTemplate jdbcTemplate;

    /**
     * 解析当前空间：显式参数 / X-Space-Id 优先；卖方 / 服务商未携带时回退到其伙伴所属空间（ts_partner.space_id），
     * 因为伙伴账号不是空间成员，前端 store 的 mySpaces 为空、不会附带 X-Space-Id。
     */
    public Long resolveSpaceId(Long explicit) {
        Long id = SpaceContext.of(explicit);
        if (id != null) {
            return id;
        }
        if (subjectScope() == null) {
            return null;
        }
        List<Long> ids = jdbcTemplate.queryForList(
            "select space_id from ts_partner where account_user_id = ? and del_flag = '0' order by partner_id limit 1", Long.class, LoginHelper.getUserId());
        return ids.isEmpty() ? null : ids.get(0);
    }

    public boolean isAuditor() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(AUDITOR_ROLES::contains);
    }

    /** 卖方 / 服务商：返回其主体 ID（限定查询范围）；其他角色返回 null（不限定） */
    public Long subjectScope() {
        if (LoginHelper.isSuperAdmin()) {
            return null;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        boolean subjectOnly = roles != null && roles.stream().anyMatch(SUBJECT_ROLES::contains)
            && roles.stream().noneMatch(AUDITOR_ROLES::contains);
        if (!subjectOnly) {
            return null;
        }
        Long sid = subjectGateway.currentUserSubjectId(LoginHelper.getUserId());
        // 未绑定主体的卖方 / 服务商：返回一个不可能命中的主体，避免泄露全量
        return sid == null ? -1L : sid;
    }

    /** 校验卖方 / 服务商只能操作本主体对象 */
    public void checkSubject(Long objSubjectId) {
        Long scope = subjectScope();
        if (scope != null && !scope.equals(objSubjectId)) {
            throw new ServiceException("仅可操作本主体的对象");
        }
    }

    /** 空间必须已生效，且当前登录人对该空间有访问权（卖方 / 服务商按伙伴所属空间不再二次校验成员关系） */
    public TsSpace requireEffectiveSpace(Long spaceId) {
        if (spaceId == null) {
            throw new ServiceException("请先选择空间");
        }
        TsSpace space = spaceService.getEntity(spaceId);
        if (space == null) {
            throw new ServiceException("子空间不存在");
        }
        if (!SpaceStatusEnum.EFFECTIVE.getCode().equals(space.getStatus())) {
            throw new ServiceException("空间已停用，不允许发起上下架申请");
        }
        if (subjectScope() == null) {
            spaceService.checkAccess(spaceId);
        }
        return space;
    }
}
