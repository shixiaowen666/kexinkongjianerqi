package org.dromara.trustspace.clue.support;

import org.dromara.common.core.domain.dto.RoleDTO;
import org.dromara.common.core.domain.model.LoginUser;
import org.dromara.common.satoken.utils.LoginHelper;

import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * CRM（线索 / 商机 / 项目）数据范围判定
 * <p>
 * 与 /trustspace/workbench/eco 的口径一致：管理员 / 操作员 全量（ALL）；部门负责人 本部门（DEPT，owner_dept_id）；
 * 客户经理 本人（SELF，owner_user_id）。写操作归属校验：ALL 任意；DEPT 本部门；SELF 本人负责或本人创建。
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public final class CrmScope {

    private static final Set<String> ALL_SCOPE = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final String LEADER = "ts_dept_leader";

    private CrmScope() {
    }

    public enum Level { ALL, DEPT, SELF }

    public static Level level() {
        if (LoginHelper.isSuperAdmin()) {
            return Level.ALL;
        }
        LoginUser u = LoginHelper.getLoginUser();
        List<String> roles = u.getRoles() == null ? List.of() : u.getRoles().stream().map(RoleDTO::getRoleKey).toList();
        if (roles.stream().anyMatch(ALL_SCOPE::contains)) {
            return Level.ALL;
        }
        if (roles.contains(LEADER) && u.getDeptId() != null) {
            return Level.DEPT;
        }
        return Level.SELF;
    }

    public static boolean isAll() {
        return level() == Level.ALL;
    }

    public static boolean isLeaderOrAbove() {
        return level() != Level.SELF;
    }

    /** 当前登录人是否可操作该记录（归属校验） */
    public static boolean canOperate(Long ownerUserId, Long ownerDeptId, Long createBy) {
        Level lv = level();
        if (lv == Level.ALL) {
            return true;
        }
        Long uid = LoginHelper.getUserId();
        if (Objects.equals(ownerUserId, uid) || Objects.equals(createBy, uid)) {
            return true;
        }
        return lv == Level.DEPT && ownerDeptId != null && Objects.equals(ownerDeptId, LoginHelper.getDeptId());
    }
}
