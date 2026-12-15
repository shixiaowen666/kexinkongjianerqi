package org.dromara.trustspace.task.domain.bo;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 受理人入参：PARTNER 传 partnerId（受理账号取伙伴绑定账号）；STAFF 传 receiverId（sys_user）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsTaskReceiverBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotBlank(message = "受理人类型不能为空")
    private String receiverType;
    private Long partnerId;
    private Long receiverId;
}
