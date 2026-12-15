package org.dromara.trustspace.profile.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.profile.domain.TsCustomerProfile;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * 客户画像视图对象（列表联系人手机号脱敏；详情 withContacts=true 时完整并留痕）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsCustomerProfile.class)
public class TsCustomerProfileVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long profileId;
    private String customerName;
    private Long subjectId;
    private Long partnerId;
    private String industryCode;
    private String industryName;
    private String companyScale;
    private String typePreference;
    private List<String> typePreferenceList;
    private String budgetRange;
    private String activityLevel;
    private String profileTag;
    private Integer demandCount;
    private BigDecimal demandAmount;
    private Integer dealCount;
    private BigDecimal dealAmount;
    private Date lastTouchTime;
    private String lastTouchDesc;
    private String contactsJson;
    /** 联系人（列表脱敏） */
    private List<Map<String, Object>> contacts;
    private Date refreshTime;
    /** 距今未触达天数 */
    private Long idleDays;
    /** 标签判定依据（可复核） */
    private String tagReason;
    /** 详情：近期需求 */
    private List<Map<String, Object>> recentDemands;
    /** 详情：近期商机 */
    private List<Map<String, Object>> recentOpportunities;
    /** 详情：近期跟进 */
    private List<Map<String, Object>> recentFollows;
}
