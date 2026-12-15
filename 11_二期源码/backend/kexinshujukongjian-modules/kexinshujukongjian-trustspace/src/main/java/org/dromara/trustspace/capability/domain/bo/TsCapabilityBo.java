package org.dromara.trustspace.capability.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.capability.domain.TsCapability;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 能力登记 / 编辑入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsCapability.class, reverseConvertGenerate = false)
public class TsCapabilityBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "能力 ID 不能为空", groups = EditGroup.class)
    private Long capabilityId;

    /** 为空取 X-Space-Id */
    private Long spaceId;

    /** INTERNAL 内部 / PARTNER 生态伙伴 */
    @NotBlank(message = "能力来源不能为空", groups = {AddGroup.class, EditGroup.class})
    private String capSource;

    /** PARTNER 来源必填 */
    private Long partnerId;

    @Xss(message = "能力名称不能包含脚本字符")
    @NotBlank(message = "能力名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 40, message = "能力名称不超过 40 字", groups = {AddGroup.class, EditGroup.class})
    private String capabilityName;

    /** REGISTER / EVALUATE / MATCH / SOLUTION / TECH / CONSULT / TRAIN */
    @NotBlank(message = "能力类型不能为空", groups = {AddGroup.class, EditGroup.class})
    private String capabilityType;

    @NotBlank(message = "服务内容不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 1000, message = "服务内容不超过 1000 字", groups = {AddGroup.class, EditGroup.class})
    private String serviceContent;

    /** 适用场景标签，逗号分隔，最多 5 个 */
    @Size(max = 200, message = "场景标签过长", groups = {AddGroup.class, EditGroup.class})
    private String sceneTags;

    @Pattern(regexp = "^$|^1\\d{10}$", message = "联系电话须为 11 位手机号", groups = {AddGroup.class, EditGroup.class})
    private String contactPhone;

    @Size(max = 500, message = "备注不超过 500 字", groups = {AddGroup.class, EditGroup.class})
    private String remark;

    /** 内部能力提供人（sys_user）ID 列表；PARTNER 来源可空 */
    private List<Long> providerUserIds;
}
