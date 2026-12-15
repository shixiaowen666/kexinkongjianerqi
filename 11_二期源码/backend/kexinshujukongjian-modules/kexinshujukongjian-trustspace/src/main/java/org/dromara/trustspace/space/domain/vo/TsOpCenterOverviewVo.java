package org.dromara.trustspace.space.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 子空间运营中心概览卡（P05）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsOpCenterOverviewVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private TsSpaceVo space;
    private TsSpaceTemplateVo template;
    private long memberCount;
    private long resourceCount;
    private long productCount;
    private long partnerCount;
    private long demandCount;
    private long pendingShelfCount;
    private long pendingTodoCount;
}
