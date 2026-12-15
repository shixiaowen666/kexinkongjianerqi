package org.dromara.trustspace.task.job;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.trustspace.task.domain.vo.TsTaskOverdueScanVo;
import org.dromara.trustspace.task.service.ITsTaskService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 任务逾期提醒定时任务：每日 09:00 扫描 deadline 已过且未完成的任务 → 置 OVERDUE + TASK_REMIND 消息（受理人 + 分派人，同日幂等）
 * <p>
 * 开关：trustspace.task.overdue-scan-enabled=false 可关闭（默认开启）；同逻辑可经 POST /trustspace/task/overdueScan 手动触发（冒烟 / 运维）。
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Component
@EnableScheduling
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.task", name = "overdue-scan-enabled", havingValue = "true", matchIfMissing = true)
public class TsTaskOverdueJob {

    private final ITsTaskService taskService;

    @Scheduled(cron = "0 0 9 * * ?")
    public void scan() {
        try {
            TsTaskOverdueScanVo vo = taskService.overdueScan();
            log.info("[W3] 任务逾期定时扫描完成：scanned={} marked={} notified={} skipped={}", vo.getScanned(), vo.getMarked(), vo.getNotified(), vo.getSkipped());
        } catch (Exception ex) {
            log.error("[W3] 任务逾期定时扫描失败", ex);
        }
    }
}
