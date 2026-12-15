package org.dromara.trustspace.capability.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 能力目录查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsCapabilityQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 名称 / 编号 / 服务内容 */
    private String keyword;
    /** 为空取 X-Space-Id；0 = 不按空间过滤 */
    private Long spaceId;
    /** INTERNAL / PARTNER */
    private String capSource;
    private List<String> capabilityTypes;
    private String sceneTag;
    private Long partnerId;
    /** 0 启用 / 1 停用 */
    private String status;
}
