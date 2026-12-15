package org.dromara.trustspace.common.service.impl;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.ServletUtils;
import org.dromara.common.core.utils.ip.AddressUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.domain.TsSensitiveViewLog;
import org.dromara.trustspace.common.domain.TsVisitLog;
import org.dromara.trustspace.common.mapper.TsSensitiveViewLogMapper;
import org.dromara.trustspace.common.mapper.TsVisitLogMapper;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Date;

/**
 * 敏感留痕 / 访问埋点 实现（埋点异步写入）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class SensitiveLogServiceImpl implements SensitiveLogService {

    private final TsSensitiveViewLogMapper viewLogMapper;
    private final TsVisitLogMapper visitLogMapper;

    @Override
    public void record(String action, String objType, Long objId, String fieldName, Long spaceId, String remark) {
        TsSensitiveViewLog log = new TsSensitiveViewLog();
        log.setAction(action);
        log.setObjType(objType);
        log.setObjId(objId);
        log.setFieldName(fieldName);
        log.setSpaceId(spaceId);
        log.setUserId(LoginHelper.getUserId());
        log.setUserName(LoginHelper.getLoginUser().getNickname());
        log.setViewIp(safeIp());
        log.setViewTime(new Date());
        log.setRemark(remark);
        viewLogMapper.insert(log);
    }

    /**
     * 访问埋点：在调用线程（有 Sa-Token / Servlet 上下文）取 userId 与 IP，再交给异步线程落库。
     * 修复（2026-12-12，W2 R4 发现）：原实现整个方法 @Async，异步线程无请求上下文导致 user_id / visit_ip 恒为空。
     */
    @Override
    public void visit(String objType, Long objId, Long spaceId) {
        TsVisitLog log = new TsVisitLog();
        log.setObjType(objType);
        log.setObjId(objId);
        log.setSpaceId(spaceId);
        log.setUserId(safeUserId());
        log.setVisitIp(safeIp());
        log.setVisitTime(new Date());
        self().insertVisitAsync(log);
    }

    /** 异步落库（仅做 insert，不再读任何线程上下文） */
    @Async
    public void insertVisitAsync(TsVisitLog log) {
        visitLogMapper.insert(log);
    }

    /** 通过代理调用自身以使 @Async 生效（同类内部直接调用不会经过 AOP） */
    private SensitiveLogServiceImpl self() {
        return org.dromara.common.core.utils.SpringUtils.getBean(SensitiveLogServiceImpl.class);
    }

    private Long safeUserId() {
        try {
            return LoginHelper.isLogin() ? LoginHelper.getUserId() : null;
        } catch (Exception e) {
            return null;
        }
    }

    private String safeIp() {
        try {
            return ServletUtils.getClientIP();
        } catch (Exception e) {
            return null;
        }
    }
}
