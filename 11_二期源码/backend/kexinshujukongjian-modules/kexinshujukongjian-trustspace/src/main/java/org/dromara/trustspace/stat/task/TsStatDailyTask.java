package org.dromara.trustspace.stat.task;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.trustspace.stat.domain.vo.TsStatRebuildVo;
import org.dromara.trustspace.stat.service.ITsStatService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * 经营日汇总定时任务：每日 00:30 重算前一日 ts_stat_daily / ts_stat_dim_daily（delete-then-insert 该日期）
 * <p>
 * 说明：本项目未启用 SnailJob，采用 Spring @Scheduled；配置 trustspace.stat.daily-task.enabled=false 可关闭；
 * 同逻辑可经 POST /trustspace/stat/rebuild?date= 手动触发（权限 ts:cockpit:rebuild）。
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Component
@EnableScheduling
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.stat.daily-task", name = "enabled", havingValue = "true", matchIfMissing = true)
public class TsStatDailyTask {

    private final ITsStatService statService;

    @Scheduled(cron = "0 30 0 * * ?")
    public void rebuildYesterday() {
        LocalDate d = LocalDate.now().minusDays(1);
        try {
            TsStatRebuildVo r = statService.rebuild(d);
            log.info("[W6] 经营日汇总任务完成 date={} daily={} dim={} cost={}ms", d, r.getDailyRows(), r.getDimRows(), r.getCostMs());
        } catch (Exception e) {
            log.error("[W6] 经营日汇总任务失败 date={}", d, e);
        }
    }
}
