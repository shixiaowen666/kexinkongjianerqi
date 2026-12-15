package org.dromara.trustspace.profile.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 画像刷新结果
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsCustomerProfileRefreshVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private int total;
    private int inserted;
    private int updated;
    private int highPotential;
    private int stable;
    private int churnRisk;
    private Date refreshTime;
    private long costMs;
}
