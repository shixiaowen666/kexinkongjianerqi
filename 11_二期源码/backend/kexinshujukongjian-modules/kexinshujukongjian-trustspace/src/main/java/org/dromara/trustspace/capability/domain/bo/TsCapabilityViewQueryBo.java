package org.dromara.trustspace.capability.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 能力资源库（生态端只读视图）检索条件 —— W3 的 TsCapabilityQueryBo 为登记侧条件，二者并存
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsCapabilityViewQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 名称 / 编号 / 服务内容 / 提供方 */
    private String keyword;
    /** INTERNAL / PARTNER；空=全部 */
    private String capSource;
    private List<String> capabilityTypes;
    /** 场景标签（任一命中） */
    private List<String> sceneTags;
    /** 仅启用（默认 true） */
    private Boolean activeOnly;
    private Long partnerId;
}
