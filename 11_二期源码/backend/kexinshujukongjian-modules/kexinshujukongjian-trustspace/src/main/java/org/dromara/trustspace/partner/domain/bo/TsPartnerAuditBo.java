package org.dromara.trustspace.partner.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 入驻审核入参（通过 / 驳回）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPartnerAuditBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "申请 ID 不能为空")
    private Long applyId;

    /** 审核意见：通过选填、驳回必填（服务端校验） */
    @Size(max = 500, message = "审核意见不超过 500 字")
    private String opinion;

    /** 通过时可指定绑定登录账号（sys_user），授卖方 / 服务商角色；为空则仅建档 */
    private Long accountUserId;

    /** 通过时初始分级，缺省 NORMAL */
    private String partnerLevel;

    /** 通过时指定客户经理，缺省取申请人（代填人） */
    private Long managerUserId;
}
