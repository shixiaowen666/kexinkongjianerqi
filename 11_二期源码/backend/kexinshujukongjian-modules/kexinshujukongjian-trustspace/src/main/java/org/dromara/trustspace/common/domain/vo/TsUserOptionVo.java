package org.dromara.trustspace.common.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 人员选项 VO（下拉选择用，仅暴露非敏感字段）
 * <p>
 * 用途：空间负责人 / 任务指派人 / 商机协同人等选择框，所有登录用户可用，不受 system:user:list 权限与部门数据权限限制。
 * 手机号仅返回脱敏后的值，完整号码不出接口。
 *
 * @author 蚂蚁
 * @since 2026-12-11
 */
@Data
public class TsUserOptionVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long userId;
    private String userName;
    private String nickName;
    private Long deptId;
    private String deptName;
    /** 脱敏手机号（138****1003） */
    private String phoneMasked;
    /** 完整手机号：仅在 withPhone=true 且有 ts:space:list 等运营权限时返回，用于负责人手机自动带出 */
    private String phonenumber;
}
