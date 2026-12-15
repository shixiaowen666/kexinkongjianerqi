package org.dromara.trustspace.message.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.constant.SystemConstants;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.mybatis.helper.DataPermissionHelper;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.system.domain.SysRole;
import org.dromara.system.domain.SysUser;
import org.dromara.system.mapper.SysRoleMapper;
import org.dromara.system.mapper.SysUserMapper;
import org.dromara.system.mapper.SysUserRoleMapper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.message.domain.TsMessage;
import org.dromara.trustspace.message.domain.TsMessageRead;
import org.dromara.trustspace.message.domain.bo.TsMessagePublishBo;
import org.dromara.trustspace.message.domain.bo.TsMessageQueryBo;
import org.dromara.trustspace.message.domain.vo.TsMessageVo;
import org.dromara.trustspace.message.enums.MsgTargetTypeEnum;
import org.dromara.trustspace.message.enums.MsgTypeEnum;
import org.dromara.trustspace.message.mapper.TsMessageMapper;
import org.dromara.trustspace.message.mapper.TsMessageReadMapper;
import org.dromara.trustspace.message.service.ITsMessageService;
import org.dromara.trustspace.space.domain.TsSpaceMember;
import org.dromara.trustspace.space.mapper.TsSpaceMemberMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 消息中心实现
 * <p>
 * 设计：发布时按目标解析为用户集合，为每人预生成 ts_message_read(read_flag=0)；
 * 收件箱 / 未读数全部基于 ts_message_read 按 user_id 查询，不再在运行期解析 ROLE/SPACE/ALL（金仓友好、索引命中）。
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsMessageServiceImpl implements ITsMessageService {

    private static final int MAX_TARGET_IDS_LEN = 2000;

    private final TsMessageMapper messageMapper;
    private final TsMessageReadMapper readMapper;
    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysUserRoleMapper userRoleMapper;
    private final TsSpaceMemberMapper memberMapper;

    @Override
    public TableDataInfo<TsMessageVo> page(TsMessageQueryBo bo, PageQuery pageQuery) {
        Long uid = LoginHelper.getUserId();
        if (Boolean.TRUE.equals(bo.getSentByMe())) {
            return pageSent(bo, pageQuery, uid);
        }
        // 1) 我的已读表 → 消息 ID 集合（按未读过滤）
        LambdaQueryWrapper<TsMessageRead> rq = Wrappers.<TsMessageRead>lambdaQuery().eq(TsMessageRead::getUserId, uid);
        if (bo.getUnreadOnly() != null) {
            rq.eq(TsMessageRead::getReadFlag, bo.getUnreadOnly() ? TsConstants.NO : TsConstants.YES);
        }
        List<TsMessageRead> mine = readMapper.selectList(rq);
        if (mine.isEmpty()) {
            return TableDataInfo.build(new Page<>(pageQuery.getPageNum() == null ? 1 : pageQuery.getPageNum(), pageQuery.getPageSize() == null ? 10 : pageQuery.getPageSize()));
        }
        Map<Long, TsMessageRead> readMap = mine.stream().collect(Collectors.toMap(TsMessageRead::getMessageId, Function.identity(), (a, b) -> a));
        // 2) 消息主表过滤
        LambdaQueryWrapper<TsMessage> lqw = Wrappers.<TsMessage>lambdaQuery().in(TsMessage::getMessageId, readMap.keySet());
        applyCommonFilter(lqw, bo);
        lqw.orderByDesc(TsMessage::getSendTime);
        Page<TsMessageVo> page = messageMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(v -> fillRead(v, readMap.get(v.getMessageId())));
        return TableDataInfo.build(page);
    }

    private TableDataInfo<TsMessageVo> pageSent(TsMessageQueryBo bo, PageQuery pageQuery, Long uid) {
        LambdaQueryWrapper<TsMessage> lqw = Wrappers.<TsMessage>lambdaQuery().eq(TsMessage::getSenderId, uid);
        applyCommonFilter(lqw, bo);
        lqw.orderByDesc(TsMessage::getSendTime);
        Page<TsMessageVo> page = messageMapper.selectVoPage(pageQuery.build(), lqw);
        List<Long> ids = page.getRecords().stream().map(TsMessageVo::getMessageId).toList();
        if (!ids.isEmpty()) {
            List<TsMessageRead> reads = readMapper.selectList(Wrappers.<TsMessageRead>lambdaQuery()
                .select(TsMessageRead::getMessageId, TsMessageRead::getReadFlag).in(TsMessageRead::getMessageId, ids));
            Map<Long, List<TsMessageRead>> group = reads.stream().collect(Collectors.groupingBy(TsMessageRead::getMessageId));
            page.getRecords().forEach(v -> {
                List<TsMessageRead> rs = group.getOrDefault(v.getMessageId(), List.of());
                v.setTargetCount((long) rs.size());
                v.setReadCount(rs.stream().filter(r -> TsConstants.YES.equals(r.getReadFlag())).count());
            });
        }
        return TableDataInfo.build(page);
    }

    private void applyCommonFilter(LambdaQueryWrapper<TsMessage> lqw, TsMessageQueryBo bo) {
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsMessage::getTitle, kw).or().like(TsMessage::getContent, kw));
        }
        lqw.in(bo.getMsgTypes() != null && !bo.getMsgTypes().isEmpty(), TsMessage::getMsgType, bo.getMsgTypes());
        // 空间过滤：显式 spaceId>0 → 该空间 + 全局（space_id 为空）；0 → 不过滤；为空 → 不过滤（收件箱按人已天然收敛）
        if (bo.getSpaceId() != null && bo.getSpaceId() > 0) {
            Long sid = bo.getSpaceId();
            lqw.and(w -> w.eq(TsMessage::getSpaceId, sid).or().isNull(TsMessage::getSpaceId));
        }
    }

    @Override
    public TsMessageVo getById(Long messageId) {
        TsMessageVo vo = messageMapper.selectVoById(messageId);
        if (vo == null) {
            throw new ServiceException("消息不存在");
        }
        Long uid = LoginHelper.getUserId();
        TsMessageRead r = readMapper.selectOne(Wrappers.<TsMessageRead>lambdaQuery()
            .eq(TsMessageRead::getMessageId, messageId).eq(TsMessageRead::getUserId, uid));
        if (r == null && !Objects.equals(vo.getSenderId(), uid) && !LoginHelper.isSuperAdmin()) {
            throw new ServiceException("无权查看该消息");
        }
        fillRead(vo, r);
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void read(Long messageId) {
        Long uid = LoginHelper.getUserId();
        TsMessageRead r = readMapper.selectOne(Wrappers.<TsMessageRead>lambdaQuery()
            .eq(TsMessageRead::getMessageId, messageId).eq(TsMessageRead::getUserId, uid));
        if (r == null) {
            throw new ServiceException("消息不存在或不属于当前用户");
        }
        if (TsConstants.YES.equals(r.getReadFlag())) {
            return;
        }
        r.setReadFlag(TsConstants.YES);
        r.setReadTime(new Date());
        readMapper.updateById(r);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int readAll() {
        TsMessageRead upd = new TsMessageRead();
        upd.setReadFlag(TsConstants.YES);
        upd.setReadTime(new Date());
        return readMapper.update(upd, Wrappers.<TsMessageRead>lambdaQuery()
            .eq(TsMessageRead::getUserId, LoginHelper.getUserId()).eq(TsMessageRead::getReadFlag, TsConstants.NO));
    }

    @Override
    public long unreadCount() {
        return readMapper.selectCount(Wrappers.<TsMessageRead>lambdaQuery()
            .eq(TsMessageRead::getUserId, LoginHelper.getUserId()).eq(TsMessageRead::getReadFlag, TsConstants.NO));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long publish(TsMessagePublishBo bo) {
        if (!MsgTypeEnum.isValid(bo.getMsgType())) {
            throw new ServiceException("消息类型不合法");
        }
        if (!MsgTargetTypeEnum.isValid(bo.getTargetType())) {
            throw new ServiceException("目标类型不合法");
        }
        MsgTargetTypeEnum tt = MsgTargetTypeEnum.valueOf(bo.getTargetType());
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        Set<Long> users;
        String targetIds = null;
        switch (tt) {
            case USER -> {
                if (bo.getTargetIds() == null || bo.getTargetIds().isEmpty()) {
                    throw new ServiceException("请选择接收用户");
                }
                List<Long> ids = bo.getTargetIds().stream().filter(StringUtils::isNumeric).map(Long::valueOf).distinct().toList();
                users = activeUsers(ids);
                targetIds = ids.stream().map(String::valueOf).collect(Collectors.joining(","));
            }
            case ROLE -> {
                if (bo.getTargetIds() == null || bo.getTargetIds().isEmpty()) {
                    throw new ServiceException("请选择接收角色");
                }
                users = usersByRoleKeys(bo.getTargetIds());
                targetIds = String.join(",", bo.getTargetIds());
            }
            case SPACE -> {
                if (spaceId == null) {
                    throw new ServiceException("请先选择空间");
                }
                users = usersBySpace(spaceId);
            }
            default -> {
                users = allActiveUsers();
                spaceId = null;
            }
        }
        if (users.isEmpty()) {
            throw new ServiceException("目标范围内没有可接收的用户");
        }
        if (targetIds != null && targetIds.length() > MAX_TARGET_IDS_LEN) {
            throw new ServiceException("目标数量过多，请拆分发送");
        }
        return send(bo.getMsgType(), spaceId, bo.getTitle(), bo.getContent(), null, null, bo.getRoutePath(),
            tt.getCode(), targetIds, users, LoginHelper.getUserId(), LoginHelper.getLoginUser().getNickname());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long sendToUsers(String msgType, Long spaceId, String title, String content, String bizType, Long bizId, String routePath, Collection<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return null;
        }
        Set<Long> users = activeUsers(new ArrayList<>(userIds));
        if (users.isEmpty()) {
            return null;
        }
        String ids = users.stream().map(String::valueOf).collect(Collectors.joining(","));
        return send(msgType, spaceId, title, content, bizType, bizId, routePath, MsgTargetTypeEnum.USER.getCode(), ids, users, null, "系统");
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long sendToRoles(String msgType, Long spaceId, String title, String content, String bizType, Long bizId, String routePath, Collection<String> roleKeys) {
        if (roleKeys == null || roleKeys.isEmpty()) {
            return null;
        }
        Set<Long> users = usersByRoleKeys(roleKeys);
        if (users.isEmpty()) {
            return null;
        }
        return send(msgType, spaceId, title, content, bizType, bizId, routePath, MsgTargetTypeEnum.ROLE.getCode(), String.join(",", roleKeys), users, null, "系统");
    }

    // ------------------------------------------------------------------ private

    private Long send(String msgType, Long spaceId, String title, String content, String bizType, Long bizId, String routePath,
                      String targetType, String targetIds, Set<Long> users, Long senderId, String senderName) {
        Date now = new Date();
        TsMessage m = new TsMessage();
        m.setSpaceId(spaceId);
        m.setMsgType(msgType);
        m.setTitle(StringUtils.substring(title, 0, 200));
        m.setContent(StringUtils.substring(content, 0, 2000));
        m.setSenderId(senderId);
        m.setSenderName(senderName);
        m.setBizType(bizType);
        m.setBizId(bizId);
        m.setRoutePath(routePath);
        m.setTargetType(targetType);
        m.setTargetIds(targetIds);
        m.setSendTime(now);
        m.setDelFlag(TsConstants.DEL_NORMAL);
        m.setCreateBy(LoginHelper.isLogin() ? LoginHelper.getUserId() : senderId);
        m.setCreateTime(now);
        messageMapper.insert(m);
        List<TsMessageRead> reads = new ArrayList<>(users.size());
        for (Long u : users) {
            TsMessageRead r = new TsMessageRead();
            r.setMessageId(m.getMessageId());
            r.setUserId(u);
            r.setReadFlag(TsConstants.NO);
            reads.add(r);
        }
        readMapper.insertBatch(reads);
        return m.getMessageId();
    }

    private void fillRead(TsMessageVo vo, TsMessageRead r) {
        vo.setReadFlag(r != null && TsConstants.YES.equals(r.getReadFlag()));
        vo.setReadTime(r == null ? null : r.getReadTime());
    }

    private Set<Long> activeUsers(List<Long> ids) {
        if (ids.isEmpty()) {
            return Set.of();
        }
        return DataPermissionHelper.ignore(() -> userMapper.selectList(Wrappers.<SysUser>lambdaQuery()
                .select(SysUser::getUserId).eq(SysUser::getStatus, SystemConstants.NORMAL).in(SysUser::getUserId, ids)))
            .stream().map(SysUser::getUserId).collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<Long> allActiveUsers() {
        return DataPermissionHelper.ignore(() -> userMapper.selectList(Wrappers.<SysUser>lambdaQuery()
                .select(SysUser::getUserId).eq(SysUser::getStatus, SystemConstants.NORMAL)))
            .stream().map(SysUser::getUserId).collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<Long> usersByRoleKeys(Collection<String> roleKeys) {
        List<Long> roleIds = roleMapper.selectList(Wrappers.<SysRole>lambdaQuery().select(SysRole::getRoleId).in(SysRole::getRoleKey, roleKeys))
            .stream().map(SysRole::getRoleId).toList();
        if (roleIds.isEmpty()) {
            throw new ServiceException("角色不存在");
        }
        Set<Long> ids = new LinkedHashSet<>();
        for (Long rid : roleIds) {
            ids.addAll(userRoleMapper.selectUserIdsByRoleId(rid));
        }
        return activeUsers(new ArrayList<>(ids));
    }

    private Set<Long> usersBySpace(Long spaceId) {
        List<Long> ids = memberMapper.selectList(Wrappers.<TsSpaceMember>lambdaQuery()
                .select(TsSpaceMember::getUserId).eq(TsSpaceMember::getSpaceId, spaceId).eq(TsSpaceMember::getStatus, "0"))
            .stream().map(TsSpaceMember::getUserId).distinct().toList();
        return activeUsers(ids);
    }
}
