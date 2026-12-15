package org.dromara.trustspace.capability.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;

/**
 * 能力库 ts_capability（内部能力 / 生态伙伴能力；W4 只读本表，字段名稳定）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_capability")
public class TsCapability extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long capabilityId;
    private String capabilityNo;
    private Long spaceId;
    /** INTERNAL / PARTNER */
    private String capSource;
    private Long partnerId;
    private String capabilityName;
    private String capabilityType;
    private String serviceContent;
    private String providerNames;
    private Long providerDeptId;
    private String providerDept;
    private String sceneTags;
    private String contactPhone;
    /** 0 启用 / 1 停用 */
    private String status;
    @TableLogic
    private String delFlag;
    private String remark;
}
