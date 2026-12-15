package org.dromara.trustspace.project.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * 项目超期扫描结果（定时任务 / 手动触发共用；台账 W5-R4-4）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W5)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectOverdueScanVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 扫描到的「计划结束日已过且仍 PENDING/IN_PROGRESS」项目数 */
    private int scanned;
    /** 本次新置为 DELAYED 的项目数 */
    private int marked;
    /** 本次实际发出超期提醒的项目数（负责人为空的跳过） */
    private int notified;
    /** 本次置为 DELAYED 的项目编号 */
    private List<String> markedProjectNos = new ArrayList<>();
}
