package org.dromara.trustspace.project.job;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.trustspace.project.service.ITsProjectService;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 项目超期定时任务：每日 01:00 将 plan_end_date < today 且 PENDING/IN_PROGRESS 的项目置为 DELAYED
 * <p>
 * 说明：本项目未启用 SnailJob（kexinshujukongjian-common-job 未引入 admin），采用 Spring @Scheduled；
 * 同逻辑可经 POST /trustspace/project/job/overdue 手动触发（冒烟 / 运维）。
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Component
@EnableScheduling
@RequiredArgsConstructor
public class TsProjectOverdueJob {

    private final ITsProjectService projectService;

    @Scheduled(cron = "0 0 1 * * ?")
    public void markOverdue() {
        int n = projectService.markOverdue();
        log.info("[W5] 项目超期任务执行完成，置 DELAYED {} 条", n);
    }
}
