package org.dromara.trustspace.space.service;

import org.dromara.trustspace.space.domain.bo.TsSpaceMemberBo;
import org.dromara.trustspace.space.domain.vo.TsOpCenterOverviewVo;
import org.dromara.trustspace.space.domain.vo.TsSpaceMemberVo;

import java.util.List;

/**
 * 子空间成员 / 运营中心概览服务（P05）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsSpaceMemberService {

    /** 成员列表（不分页，空间成员通常 ≤ 50；按角色权重 + 加入时间） */
    List<TsSpaceMemberVo> list(Long spaceId, String keyword, String memberRole);

    /** 新增成员：同一用户同一空间唯一；SPACE_ADMIN 授 RuoYi 角色 11 */
    Long add(TsSpaceMemberBo bo);

    /** 停用 / 启用（空间负责人不可停用） */
    void toggle(Long memberId, boolean enable);

    /** 移除（空间负责人不可移除；移除后若该用户不再是任何空间的 SPACE_ADMIN，不回收角色 11——由系统管理员维护） */
    void remove(Long memberId);

    /** 运营中心概览卡 */
    TsOpCenterOverviewVo overview(Long spaceId);
}
