package org.dromara.trustspace.space.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 空间成员新增 Bo
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsSpaceMemberBo {
    private Long spaceId;
    @NotNull(message = "请选择用户")
    private Long userId;
    @NotBlank(message = "请选择成员角色")
    @Pattern(regexp = "SPACE_ADMIN|OPERATOR|VIEWER", message = "成员角色取值非法")
    private String memberRole;
    @Size(max = 255)
    private String remark;
}
