package org.dromara.trustspace.capability.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.capability.domain.TsCapabilityProvider;

import java.io.Serial;
import java.io.Serializable;

/**
 * 能力提供人视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsCapabilityProvider.class)
public class TsCapabilityProviderVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long capabilityId;
    private Long userId;
    private String userName;
    private Long deptId;
    private String deptName;
    private Integer sortNo;
}
