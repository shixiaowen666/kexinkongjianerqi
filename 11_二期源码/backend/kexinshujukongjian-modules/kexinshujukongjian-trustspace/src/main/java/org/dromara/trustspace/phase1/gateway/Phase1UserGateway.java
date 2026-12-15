package org.dromara.trustspace.phase1.gateway;

import org.dromara.trustspace.phase1.dto.P1UserDTO;

import java.util.List;

/**
 * 一期能力适配层 · 已注册用户（空间负责人须为一期已注册用户）
 * <p>
 * 本地实现直接读 RuoYi sys_user；远程实现对接一期用户中心。
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface Phase1UserGateway {

    /** 按关键字（姓名 / 手机号 / 账号）检索，最多 50 条 */
    List<P1UserDTO> search(String keyword, Long deptId);

    P1UserDTO getById(Long userId);

    /** 是否一期已注册用户 */
    boolean exists(Long userId);
}
