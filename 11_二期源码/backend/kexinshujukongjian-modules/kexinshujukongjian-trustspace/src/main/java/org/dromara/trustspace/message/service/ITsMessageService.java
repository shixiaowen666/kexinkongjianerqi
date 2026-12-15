package org.dromara.trustspace.message.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.message.domain.bo.TsMessagePublishBo;
import org.dromara.trustspace.message.domain.bo.TsMessageQueryBo;
import org.dromara.trustspace.message.domain.vo.TsMessageVo;

import java.util.Collection;

/**
 * 消息中心服务（P19）：收件箱 / 已读 / 未读数 / 发布；业务模块通过 sendToUsers 发送系统消息
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsMessageService {

    /** 收件箱（当前登录人为目标的消息） */
    TableDataInfo<TsMessageVo> page(TsMessageQueryBo bo, PageQuery pageQuery);

    TsMessageVo getById(Long messageId);

    /** 标记已读（仅本人） */
    void read(Long messageId);

    /** 全部已读 */
    int readAll();

    /** 未读数（顶栏角标） */
    long unreadCount();

    /** 发布通知（管理员） */
    Long publish(TsMessagePublishBo bo);

    /** 业务系统消息：指定用户 */
    Long sendToUsers(String msgType, Long spaceId, String title, String content, String bizType, Long bizId, String routePath, Collection<Long> userIds);

    /** 业务系统消息：指定角色 key */
    Long sendToRoles(String msgType, Long spaceId, String title, String content, String bizType, Long bizId, String routePath, Collection<String> roleKeys);
}
