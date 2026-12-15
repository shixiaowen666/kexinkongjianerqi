package org.dromara.trustspace.capability.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 能力库只读视图 ts_capability（W4 P06 只读；写接口与实体 TsCapability 由 W3 拥有，此处刻意不同名以避免 typeAlias 冲突）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_capability")
public class TsCapabilityView implements Serializable {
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
    /** REGISTER / EVALUATE / MATCH / SOLUTION / TECH / CONSULT / TRAIN */
    private String capabilityType;
    private String serviceContent;
    private String providerNames;
    private Long providerDeptId;
    private String providerDept;
    private String sceneTags;
    private String contactPhone;
    /** 0 正常 / 1 停用 */
    private String status;
    @TableLogic
    private String delFlag;
    private Long createBy;
    private Date createTime;
    private Date updateTime;
    private String remark;
}
