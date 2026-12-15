package org.dromara.system.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.IdUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.constant.SystemConstants;
import org.dromara.common.core.constant.TenantConstants;
import org.dromara.common.core.domain.dto.PostDTO;
import org.dromara.common.core.domain.dto.RoleDTO;
import org.dromara.common.core.domain.model.LoginUser;
import org.dromara.common.core.enums.UserType;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.security.config.properties.Phase1AuthProperties;
import org.dromara.common.security.service.Phase1UserResolver;
import org.dromara.system.domain.SysRole;
import org.dromara.system.domain.SysUser;
import org.dromara.system.domain.SysUserRole;
import org.dromara.system.domain.vo.SysDeptVo;
import org.dromara.system.domain.vo.SysPostVo;
import org.dromara.system.domain.vo.SysRoleVo;
import org.dromara.system.domain.vo.SysUserVo;
import org.dromara.system.mapper.SysRoleMapper;
import org.dromara.system.mapper.SysUserMapper;
import org.dromara.system.mapper.SysUserRoleMapper;
import org.dromara.system.service.ISysDeptService;
import org.dromara.system.service.ISysPermissionService;
import org.dromara.system.service.ISysPostService;
import org.dromara.system.service.ISysRoleService;
import org.dromara.system.service.ISysUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 一期统一认证用户自动落地到二期本地用户，并按角色映射授予二期菜单权限
 *
 * @author 蚂蚁
 */
@Slf4j
@RequiredArgsConstructor
@Service
public class Phase1UserResolverImpl implements Phase1UserResolver {

    private final ISysUserService userService;
    private final ISysRoleService roleService;
    private final ISysDeptService deptService;
    private final ISysPostService postService;
    private final ISysPermissionService permissionService;
    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysUserRoleMapper userRoleMapper;
    private final Phase1AuthProperties phase1AuthProperties;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public LoginUser resolve(LoginUser phase1User) {
        if (phase1User == null) {
            return null;
        }
        Long localUserId = ensureLocalUser(phase1User);
        if (localUserId == null) {
            return null;
        }
        ensureLocalRoles(phase1User, localUserId);
        return buildLocalLoginUser(localUserId);
    }

    private Long ensureLocalUser(LoginUser phase1User) {
        Long phase1UserId = phase1User.getUserId();
        String userName = StringUtils.isNotBlank(phase1User.getUsername())
            ? phase1User.getUsername() : "phase1_" + phase1UserId;
        String nickName = StringUtils.isNotBlank(phase1User.getNickname())
            ? phase1User.getNickname() : userName;
        SysUserVo localUser = userService.selectUserByUserName(userName);
        if (localUser != null) {
            return localUser.getUserId();
        }
        Long localUserId = phase1UserId;
        if (localUserId != null) {
            SysUserVo collision = userService.selectUserById(localUserId);
            if (collision != null) {
                localUserId = IdUtil.getSnowflakeNextId();
            }
        } else {
            localUserId = IdUtil.getSnowflakeNextId();
        }
        SysUser user = new SysUser();
        user.setUserId(localUserId);
        user.setTenantId(StringUtils.isNotBlank(phase1User.getTenantId())
            ? phase1User.getTenantId() : TenantConstants.DEFAULT_TENANT_ID);
        Long deptId = phase1User.getDeptId();
        if (deptId != null && deptService.selectDeptById(deptId) == null) {
            deptId = null;
        }
        user.setDeptId(deptId);
        user.setUserName(userName);
        user.setNickName(nickName);
        user.setUserType(StringUtils.isNotBlank(phase1User.getUserType())
            ? phase1User.getUserType() : UserType.SYS_USER.getUserType());
        user.setPassword(StringUtils.EMPTY);
        user.setStatus(SystemConstants.NORMAL);
        user.setDelFlag(SystemConstants.NORMAL);
        user.setCreateDept(0L);
        user.setCreateBy(0L);
        user.setUpdateBy(0L);
        Date now = new Date();
        user.setCreateTime(now);
        user.setUpdateTime(now);
        user.setRemark("一期统一认证首次登录自动创建");
        userMapper.insert(user);
        log.info("一期用户首次登录，已落地到二期本地用户: phase1UserId={}, localUserId={}, userName={}",
            phase1UserId, localUserId, userName);
        return localUserId;
    }

    private void ensureLocalRoles(LoginUser phase1User, Long localUserId) {
        Set<String> mappedRoleKeys = new LinkedHashSet<>();
        Map<String, String> roleMapping = phase1AuthProperties.getRoleMapping();
        Set<String> phase1RoleKeys = phase1User.getRolePermission();
        if (roleMapping != null && phase1RoleKeys != null) {
            for (String phase1RoleKey : phase1RoleKeys) {
                String mapped = roleMapping.get(phase1RoleKey);
                if (StringUtils.isNotBlank(mapped)) {
                    mappedRoleKeys.add(mapped);
                } else {
                    log.debug("一期角色未配置二期映射，忽略: {}", phase1RoleKey);
                }
            }
        }
        String defaultRoleKey = phase1AuthProperties.getDefaultRoleKey();
        if (mappedRoleKeys.isEmpty() && StringUtils.isNotBlank(defaultRoleKey)) {
            mappedRoleKeys.add(defaultRoleKey);
        }
        List<SysRole> roles = selectRoles(mappedRoleKeys);
        if (roles.isEmpty() && StringUtils.isNotBlank(defaultRoleKey) && !mappedRoleKeys.contains(defaultRoleKey)) {
            roles = selectRoles(Set.of(defaultRoleKey));
        }
        if (roles.isEmpty()) {
            log.error("二期本地角色不存在，无法为一期用户授权: localUserId={}, roleKeys={}", localUserId, mappedRoleKeys);
            return;
        }
        Set<Long> existingRoleIds = new HashSet<>();
        List<SysUserRole> existing = userRoleMapper.selectList(
            new LambdaQueryWrapper<SysUserRole>().eq(SysUserRole::getUserId, localUserId));
        if (existing != null) {
            for (SysUserRole userRole : existing) {
                existingRoleIds.add(userRole.getRoleId());
            }
        }
        for (SysRole role : roles) {
            if (existingRoleIds.contains(role.getRoleId())) {
                continue;
            }
            SysUserRole userRole = new SysUserRole();
            userRole.setUserId(localUserId);
            userRole.setRoleId(role.getRoleId());
            userRoleMapper.insert(userRole);
            log.info("一期用户已映射二期本地角色: localUserId={}, roleKey={}", localUserId, role.getRoleKey());
        }
    }

    private List<SysRole> selectRoles(Set<String> roleKeys) {
        if (roleKeys == null || roleKeys.isEmpty()) {
            return List.of();
        }
        return roleMapper.selectList(new LambdaQueryWrapper<SysRole>()
            .in(SysRole::getRoleKey, roleKeys)
            .eq(SysRole::getStatus, SystemConstants.NORMAL));
    }

    private LoginUser buildLocalLoginUser(Long localUserId) {
        SysUserVo user = userService.selectUserById(localUserId);
        if (user == null) {
            return null;
        }
        LoginUser loginUser = new LoginUser();
        Long userId = user.getUserId();
        loginUser.setTenantId(user.getTenantId());
        loginUser.setUserId(userId);
        loginUser.setDeptId(user.getDeptId());
        loginUser.setUsername(user.getUserName());
        loginUser.setNickname(user.getNickName());
        loginUser.setUserType(user.getUserType());
        loginUser.setMenuPermission(permissionService.getMenuPermission(userId));
        loginUser.setRolePermission(permissionService.getRolePermission(userId));
        if (user.getDeptId() != null) {
            SysDeptVo dept = deptService.selectDeptById(user.getDeptId());
            if (dept != null) {
                loginUser.setDeptName(dept.getDeptName());
                loginUser.setDeptCategory(dept.getDeptCategory());
            } else {
                loginUser.setDeptName(StringUtils.EMPTY);
                loginUser.setDeptCategory(StringUtils.EMPTY);
            }
        }
        List<SysRoleVo> roles = roleService.selectRolesByUserId(userId);
        List<SysPostVo> posts = postService.selectPostsByUserId(userId);
        loginUser.setRoles(BeanUtil.copyToList(roles, RoleDTO.class));
        loginUser.setPosts(BeanUtil.copyToList(posts, PostDTO.class));
        return loginUser;
    }

}
