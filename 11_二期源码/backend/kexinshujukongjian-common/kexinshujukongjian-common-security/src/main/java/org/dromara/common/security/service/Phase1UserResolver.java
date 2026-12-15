package org.dromara.common.security.service;

import org.dromara.common.core.domain.model.LoginUser;

/**
 * 一期统一认证用户落地到二期本地用户及角色的扩展点
 *
 * @author 蚂蚁
 */
public interface Phase1UserResolver {

    /**
     * 将一期 getInfo 返回的身份解析为二期本地用户身份
     *
     * @param phase1User 一期身份（含一期 token 返回的 userId、角色 key、权限字符串）
     * @return 二期本地身份；返回 null 时由调用方回退使用一期身份
     */
    LoginUser resolve(LoginUser phase1User);

}
