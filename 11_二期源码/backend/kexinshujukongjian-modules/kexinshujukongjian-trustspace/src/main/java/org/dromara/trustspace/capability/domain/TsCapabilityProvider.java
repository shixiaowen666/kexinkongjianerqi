package org.dromara.trustspace.capability.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 能力提供人 ts_capability_provider
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_capability_provider")
public class TsCapabilityProvider implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long id;
    private Long capabilityId;
    private Long userId;
    private String userName;
    private Long deptId;
    private String deptName;
    private Integer sortNo;
}
