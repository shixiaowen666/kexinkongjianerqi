package org.dromara.trustspace.capability.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.capability.domain.TsCapabilityView;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 能力库只读视图对象（列表手机号脱敏；详情附提供人）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsCapabilityView.class)
public class TsCapabilityViewVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long capabilityId;
    private String capabilityNo;
    private Long spaceId;
    private String capSource;
    private Long partnerId;
    private String partnerName;
    private String capabilityName;
    private String capabilityType;
    private String serviceContent;
    private String providerNames;
    private Long providerDeptId;
    private String providerDept;
    private String sceneTags;
    /** 脱敏 */
    private String contactPhone;
    private String status;
    private Date createTime;
    private Date updateTime;
    private String remark;
    /** 详情：提供人（内部能力） */
    private List<ProviderVo> providers;

    @Data
    public static class ProviderVo implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Long userId;
        private String userName;
        private Long deptId;
        private String deptName;
    }
}
