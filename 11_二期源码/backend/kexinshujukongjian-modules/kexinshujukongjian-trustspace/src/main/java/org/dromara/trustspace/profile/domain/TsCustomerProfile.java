package org.dromara.trustspace.profile.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 客户需求画像 ts_customer_profile（聚合表，每日 01:10 刷新 + 手动刷新）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_customer_profile")
public class TsCustomerProfile implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long profileId;
    private String customerName;
    private Long subjectId;
    private Long partnerId;
    private String industryCode;
    private String companyScale;
    /** 需求类型偏好（逗号分隔） */
    private String typePreference;
    private String budgetRange;
    /** HIGH / MEDIUM / LOW */
    private String activityLevel;
    /** HIGH_POTENTIAL / STABLE / CHURN_RISK */
    private String profileTag;
    private Integer demandCount;
    private BigDecimal demandAmount;
    private Integer dealCount;
    private BigDecimal dealAmount;
    private Date lastTouchTime;
    private String lastTouchDesc;
    /** [{name,title,phone}] */
    private String contactsJson;
    private Date refreshTime;
}
