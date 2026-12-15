package org.dromara.trustspace.space.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 空间创建审核入参（通过 / 驳回）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsSpaceAuditBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "申请 ID 不能为空")
    private Long applyId;

    /** 审核意见：通过时选填、驳回时必填（服务端校验） */
    @Size(max = 500, message = "审核意见不超过 500 字")
    private String opinion;
}
