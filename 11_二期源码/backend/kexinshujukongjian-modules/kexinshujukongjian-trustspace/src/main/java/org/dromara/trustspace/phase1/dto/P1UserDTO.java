package org.dromara.trustspace.phase1.dto;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 一期注册用户 DTO（空间负责人 / 客户经理 选择用）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class P1UserDTO implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long userId;
    private String userName;
    private String nickName;
    private String phone;
    private Long deptId;
    private String deptName;
}
