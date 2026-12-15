package org.dromara.trustspace.portal.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 数商大厅筛选入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalPartnerQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** STRATEGIC / CORE / NORMAL */
    private String partnerLevel;
    /** SELLER / SERVICE_PROVIDER / BUYER */
    private String role;
    /** DATA_SERVICE / DATA_TRADER / THIRD_PARTY / EXPERT */
    private String subjectType;
    private String keyword;
}
