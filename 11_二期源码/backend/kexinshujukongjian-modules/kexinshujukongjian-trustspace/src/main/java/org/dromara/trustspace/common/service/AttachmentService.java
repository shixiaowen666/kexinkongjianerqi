package org.dromara.trustspace.common.service;

import org.dromara.trustspace.common.domain.AttachmentVo;

import java.util.List;
import java.util.Map;

/**
 * 通用附件服务（所有模块附件统一经此读写，文件实体在 sys_oss）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface AttachmentService {

    /** 覆盖式保存：删除 bizType+bizId+bizField 下旧关联，按顺序写入新 ossIds */
    void replace(String bizType, Long bizId, String bizField, List<Long> ossIds);

    /** 追加一条 */
    Long append(String bizType, Long bizId, String bizField, Long ossId);

    List<AttachmentVo> list(String bizType, Long bizId, String bizField);

    /** 一次取多个字段 → Map<bizField, List> */
    Map<String, List<AttachmentVo>> listGrouped(String bizType, Long bizId);

    /** 批量取多个业务 ID 的附件数量（列表「附件数」列） */
    Map<Long, Long> countByBizIds(String bizType, List<Long> bizIds);

    void removeByBiz(String bizType, Long bizId);
}
