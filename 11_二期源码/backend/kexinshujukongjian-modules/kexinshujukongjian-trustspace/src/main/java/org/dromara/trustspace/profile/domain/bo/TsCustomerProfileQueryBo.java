package org.dromara.trustspace.profile.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 客户画像查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsCustomerProfileQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 客户名称 */
    private String keyword;
    private List<String> industryCodes;
    private List<String> profileTags;
    private List<String> activityLevels;
    private String budgetRange;
    private String companyScale;
    /** 需求数 / 成交数下限（P05 筛选） */
    private Integer minDemandCount;
    private Integer minDealCount;
}
