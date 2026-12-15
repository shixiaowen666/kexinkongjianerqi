package org.dromara.trustspace.profile.job;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.trustspace.profile.service.ITsCustomerProfileService;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 客户画像定时刷新：每日 01:10（晚于 W5 项目超期任务 01:00）；同逻辑可经 POST /trustspace/profile/refresh 手动触发
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Component
@EnableScheduling
@RequiredArgsConstructor
public class TsCustomerProfileRefreshJob {

    private final ITsCustomerProfileService profileService;

    @Scheduled(cron = "0 10 1 * * ?")
    public void refresh() {
        try {
            profileService.refresh();
        } catch (Exception e) {
            log.error("[W7] 客户画像定时刷新失败", e);
        }
    }
}
