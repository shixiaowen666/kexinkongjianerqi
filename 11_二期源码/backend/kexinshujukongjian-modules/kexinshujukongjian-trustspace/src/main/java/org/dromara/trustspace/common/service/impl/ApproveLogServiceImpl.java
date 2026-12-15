package org.dromara.trustspace.common.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.domain.ApproveLogVo;
import org.dromara.trustspace.common.domain.TsApproveLog;
import org.dromara.trustspace.common.enums.ApproveActionEnum;
import org.dromara.trustspace.common.mapper.TsApproveLogMapper;
import org.dromara.trustspace.common.service.ApproveLogService;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 审批流转日志实现
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class ApproveLogServiceImpl implements ApproveLogService {

    private final TsApproveLogMapper logMapper;

    @Override
    public void record(String bizType, Long bizId, String nodeName, ApproveActionEnum action, String fromStatus, String toStatus, String opinion) {
        TsApproveLog log = new TsApproveLog();
        log.setBizType(bizType);
        log.setBizId(bizId);
        log.setNodeName(nodeName);
        log.setAction(action.getCode());
        log.setFromStatus(fromStatus);
        log.setToStatus(toStatus);
        log.setOpinion(opinion);
        if (LoginHelper.isLogin()) {
            log.setOperatorId(LoginHelper.getUserId());
            log.setOperatorName(LoginHelper.getLoginUser().getNickname());
        } else {
            log.setOperatorName("系统");
        }
        log.setOperateTime(new Date());
        logMapper.insert(log);
    }

    @Override
    public List<ApproveLogVo> list(String bizType, Long bizId) {
        return logMapper.selectList(Wrappers.<TsApproveLog>lambdaQuery()
                .eq(TsApproveLog::getBizType, bizType).eq(TsApproveLog::getBizId, bizId).orderByAsc(TsApproveLog::getOperateTime))
            .stream().map(l -> {
                ApproveLogVo v = new ApproveLogVo();
                v.setLogId(l.getLogId());
                v.setNodeName(l.getNodeName());
                v.setAction(l.getAction());
                for (ApproveActionEnum e : ApproveActionEnum.values()) {
                    if (e.getCode().equals(l.getAction())) {
                        v.setActionLabel(e.getLabel());
                    }
                }
                v.setFromStatus(l.getFromStatus());
                v.setToStatus(l.getToStatus());
                v.setOpinion(l.getOpinion());
                v.setOperatorId(l.getOperatorId());
                v.setOperatorName(l.getOperatorName());
                v.setOperateTime(l.getOperateTime());
                return v;
            }).collect(Collectors.toList());
    }
}
