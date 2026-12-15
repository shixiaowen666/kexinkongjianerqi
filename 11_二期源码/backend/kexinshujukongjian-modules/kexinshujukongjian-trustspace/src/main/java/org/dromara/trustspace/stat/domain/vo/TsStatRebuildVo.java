package org.dromara.trustspace.stat.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;

/**
 * 手动重算结果
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsStatRebuildVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private LocalDate statDate;
    private Integer dailyRows;
    private Integer dimRows;
    private Long costMs;
}
