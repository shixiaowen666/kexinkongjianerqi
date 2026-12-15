package org.dromara.trustspace.common.service;

import org.dromara.trustspace.common.domain.TsTodo;

import java.util.List;

/**
 * 统一待办服务
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface TodoService {

    /** 创建待办（角色受理） */
    Long createForRole(String endType, Long spaceId, String todoType, String title, String bizType, Long bizId, String bizNo,
                       String routePath, String perms, String roleKey, Long submitterId);

    /** 创建待办（用户受理） */
    Long createForUser(String endType, Long spaceId, String todoType, String title, String bizType, Long bizId, String bizNo,
                       String routePath, String perms, Long userId, Long submitterId);

    /** 业务办结：同一 bizType+bizId 的所有待办置为 DONE */
    void done(String bizType, Long bizId);

    /** 业务撤回 / 作废：置为 CANCELED */
    void cancel(String bizType, Long bizId);

    /** 当前登录人可见待办（按角色 / 用户 / 本人提交 过滤），倒序 */
    List<TsTodo> listMine(String endType, Long spaceId, Integer limit);

    long countMine(String endType, Long spaceId);
}
