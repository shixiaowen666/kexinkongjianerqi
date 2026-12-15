package org.dromara.trustspace.capability.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.capability.domain.TsCapability;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 能力目录视图对象（列表联系电话脱敏；详情含提供人列表）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsCapability.class)
public class TsCapabilityVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long capabilityId;
    private String capabilityNo;
    private Long spaceId;
    private String spaceName;
    private String capSource;
    private Long partnerId;
    private String partnerName;
    private String partnerNo;
    private String capabilityName;
    private String capabilityType;
    private String serviceContent;
    private String providerNames;
    private Long providerDeptId;
    private String providerDept;
    private String sceneTags;
    private String contactPhone;
    private String status;
    private String remark;
    private Long createBy;
    private String createByName;
    private Date createTime;
    private Date updateTime;
    private List<TsCapabilityProviderVo> providers;
}
