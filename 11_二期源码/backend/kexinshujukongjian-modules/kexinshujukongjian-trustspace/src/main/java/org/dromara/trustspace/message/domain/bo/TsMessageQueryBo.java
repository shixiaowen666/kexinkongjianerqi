package org.dromara.trustspace.message.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 消息收件箱查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsMessageQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private String keyword;
    private List<String> msgTypes;
    /** true 仅未读 / false 仅已读 / null 全部 */
    private Boolean unreadOnly;
    /** 为空取 X-Space-Id；不过滤空间时传 0 */
    private Long spaceId;
    /** true=我发布的（发布视角，需 ts:message:publish） */
    private Boolean sentByMe;
}
