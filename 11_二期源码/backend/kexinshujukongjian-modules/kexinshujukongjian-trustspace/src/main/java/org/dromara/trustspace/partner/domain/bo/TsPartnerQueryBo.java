package org.dromara.trustspace.partner.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 伙伴档案查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPartnerQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 名称 / 编号 / 信用代码 */
    private String keyword;
    private Long spaceId;
    private List<String> partnerLevels;
    private List<String> coopStatusList;
    private List<String> subjectTypes;
    private List<String> qualStatusList;
    /** 身份包含：SELLER / SERVICE_PROVIDER / BUYER */
    private String role;
    /** 能力标签包含 */
    private String capabilityTag;
    private Long managerUserId;
    /** 仅资质 30 天内到期 / 已过期 */
    private Boolean expiringOnly;
}
