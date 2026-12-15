package org.dromara.trustspace.partner.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 入驻申请查询条件（关键字 / 渠道 / 状态 / 身份 / 时间；spaceId 缺省取 X-Space-Id）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPartnerApplyQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 主体名称 / 申请编号 / 信用代码 */
    private String keyword;
    private Long spaceId;
    private List<String> joinChannels;
    private List<String> auditStatusList;
    private List<String> applyRoles;
    private List<String> subjectTypes;
    private Date applyTimeFrom;
    private Date applyTimeTo;
    /** 仅本人代填 */
    private Boolean mineOnly;
}
