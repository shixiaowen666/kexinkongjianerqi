package org.dromara.trustspace.task.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * 逾期扫描结果（定时任务 / 手动触发共用）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsTaskOverdueScanVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 扫描到的逾期且未完成任务数 */
    private int scanned;
    /** 本次新置为 OVERDUE 的任务数（原状态非 OVERDUE） */
    private int marked;
    /** 本次实际发出提醒的任务数（同日已提醒的跳过） */
    private int notified;
    /** 同日已提醒而跳过的任务数 */
    private int skipped;
    /** 本次发出提醒的任务编号 */
    private List<String> notifiedTaskNos = new ArrayList<>();
}
