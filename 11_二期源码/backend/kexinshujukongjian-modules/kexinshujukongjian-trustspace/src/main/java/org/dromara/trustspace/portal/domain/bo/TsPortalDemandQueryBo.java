package org.dromara.trustspace.portal.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 需求大厅筛选入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalDemandQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** PURCHASE / PROCESS / CONSULT / INTEGRATE / OTHER */
    private String demandType;
    /** URGENT / HIGH / MEDIUM / LOW */
    private String urgency;
    private String keyword;
}
