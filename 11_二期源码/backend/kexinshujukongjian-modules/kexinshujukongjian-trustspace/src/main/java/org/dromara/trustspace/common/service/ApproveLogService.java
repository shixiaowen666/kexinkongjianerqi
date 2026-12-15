package org.dromara.trustspace.common.service;

import org.dromara.trustspace.common.domain.ApproveLogVo;
import org.dromara.trustspace.common.enums.ApproveActionEnum;

import java.util.List;

/**
 * 审批流转日志服务
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ApproveLogService {

    void record(String bizType, Long bizId, String nodeName, ApproveActionEnum action, String fromStatus, String toStatus, String opinion);

    List<ApproveLogVo> list(String bizType, Long bizId);
}
