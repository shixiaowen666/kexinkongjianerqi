package org.dromara.trustspace.workbench.service;

import org.dromara.trustspace.workbench.domain.vo.EcoWorkbenchVo;
import org.dromara.trustspace.workbench.domain.vo.SpaceWorkbenchVo;

import java.time.LocalDate;

/**
 * 两端工作台聚合
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsWorkbenchService {

    /** 行业空间端：spaceId 取 X-Space-Id；period TODAY/7D/30D/CUSTOM */
    SpaceWorkbenchVo space(Long spaceId, String period, LocalDate start, LocalDate end);

    /** 生态管理端：period 7D/30D/90D/YEAR/CUSTOM（PRD 月/季/年口径由前端映射为 30D/90D/YEAR） */
    EcoWorkbenchVo eco(String period, LocalDate start, LocalDate end);
}
