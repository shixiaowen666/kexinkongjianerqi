package org.dromara.trustspace.common.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.dto.RoleDTO;
import org.dromara.common.core.domain.model.LoginUser;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.domain.TsTodo;
import org.dromara.trustspace.common.enums.TodoStatusEnum;
import org.dromara.trustspace.common.mapper.TsTodoMapper;
import org.dromara.trustspace.common.service.TodoService;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 统一待办实现
 * <p>
 * 数据规则：管理员 / 操作员 看全部角色待办；客户经理 / 部门负责人 只看本人提交的申请待办 + 指派给本人的待办。
 * 空间维度：按空间查询时，space_id 为空的「平台级待办」（如子空间创建申请）同样返回（F-1）。
 * 版本：v2.0.1  创建：AI研发  日期：2026-12-11
 * 修改记录：2026-12-13 v2.0.1 F-1 mineWrapper spaceId 过滤改为「= 当前空间 OR 为空」
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TodoServiceImpl implements TodoService {

    private final TsTodoMapper todoMapper;

    @Override
    public Long createForRole(String endType, Long spaceId, String todoType, String title, String bizType, Long bizId, String bizNo,
                              String routePath, String perms, String roleKey, Long submitterId) {
        return create(endType, spaceId, todoType, title, bizType, bizId, bizNo, routePath, perms, "ROLE", roleKey, submitterId);
    }

    @Override
    public Long createForUser(String endType, Long spaceId, String todoType, String title, String bizType, Long bizId, String bizNo,
                              String routePath, String perms, Long userId, Long submitterId) {
        return create(endType, spaceId, todoType, title, bizType, bizId, bizNo, routePath, perms, "USER", String.valueOf(userId), submitterId);
    }

    private Long create(String endType, Long spaceId, String todoType, String title, String bizType, Long bizId, String bizNo,
                        String routePath, String perms, String assigneeType, String assigneeId, Long submitterId) {
        TsTodo t = new TsTodo();
        t.setEndType(endType);
        t.setSpaceId(spaceId);
        t.setTodoType(todoType);
        t.setTitle(title);
        t.setBizType(bizType);
        t.setBizId(bizId);
        t.setBizNo(bizNo);
        t.setRoutePath(routePath);
        t.setPerms(perms);
        t.setAssigneeType(assigneeType);
        t.setAssigneeId(assigneeId);
        t.setSubmitterId(submitterId);
        t.setPriority("MEDIUM");
        t.setStatus(TodoStatusEnum.PENDING.getCode());
        todoMapper.insert(t);
        return t.getTodoId();
    }

    @Override
    public void done(String bizType, Long bizId) {
        TsTodo upd = new TsTodo();
        upd.setStatus(TodoStatusEnum.DONE.getCode());
        upd.setDoneBy(LoginHelper.isLogin() ? LoginHelper.getUserId() : null);
        upd.setDoneTime(new Date());
        todoMapper.update(upd, Wrappers.<TsTodo>lambdaQuery().eq(TsTodo::getBizType, bizType).eq(TsTodo::getBizId, bizId)
            .eq(TsTodo::getStatus, TodoStatusEnum.PENDING.getCode()));
    }

    @Override
    public void cancel(String bizType, Long bizId) {
        TsTodo upd = new TsTodo();
        upd.setStatus(TodoStatusEnum.CANCELED.getCode());
        upd.setDoneTime(new Date());
        todoMapper.update(upd, Wrappers.<TsTodo>lambdaQuery().eq(TsTodo::getBizType, bizType).eq(TsTodo::getBizId, bizId)
            .eq(TsTodo::getStatus, TodoStatusEnum.PENDING.getCode()));
    }

    @Override
    public List<TsTodo> listMine(String endType, Long spaceId, Integer limit) {
        LambdaQueryWrapper<TsTodo> lqw = mineWrapper(endType, spaceId);
        lqw.orderByDesc(TsTodo::getCreateTime);
        if (limit != null && limit > 0) {
            lqw.last("limit " + limit);
        }
        return todoMapper.selectList(lqw);
    }

    @Override
    public long countMine(String endType, Long spaceId) {
        return todoMapper.selectCount(mineWrapper(endType, spaceId));
    }

    private LambdaQueryWrapper<TsTodo> mineWrapper(String endType, Long spaceId) {
        LoginUser user = LoginHelper.getLoginUser();
        Long userId = user.getUserId();
        List<String> roleKeys = user.getRoles() == null ? List.of() : user.getRoles().stream().map(RoleDTO::getRoleKey).collect(Collectors.toList());
        LambdaQueryWrapper<TsTodo> lqw = Wrappers.<TsTodo>lambdaQuery()
            .eq(TsTodo::getStatus, TodoStatusEnum.PENDING.getCode())
            .eq(endType != null, TsTodo::getEndType, endType);
        if (spaceId != null) {
            // F-1：平台级待办（space_id 为空，如子空间创建申请）在任一空间工作台均可见
            lqw.and(w -> w.eq(TsTodo::getSpaceId, spaceId).or().isNull(TsTodo::getSpaceId));
        }
        lqw.and(w -> {
            w.and(x -> x.eq(TsTodo::getAssigneeType, "USER").eq(TsTodo::getAssigneeId, String.valueOf(userId)));
            if (!roleKeys.isEmpty()) {
                w.or(x -> x.eq(TsTodo::getAssigneeType, "ROLE").in(TsTodo::getAssigneeId, roleKeys));
            }
            w.or(x -> x.eq(TsTodo::getSubmitterId, userId));
        });
        return lqw;
    }
}
