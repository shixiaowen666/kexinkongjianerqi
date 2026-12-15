package org.dromara.trustspace.message.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 发布通知入参（USER/ROLE/SPACE/ALL）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsMessagePublishBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** NOTICE / PLATFORM（业务消息由各模块内部调用 MessageService 发送） */
    @NotBlank(message = "消息类型不能为空")
    private String msgType;

    @NotBlank(message = "标题不能为空")
    @Size(max = 200, message = "标题不超过 200 字")
    private String title;

    @Size(max = 2000, message = "内容不超过 2000 字")
    private String content;

    /** USER / ROLE / SPACE / ALL */
    @NotBlank(message = "目标类型不能为空")
    private String targetType;

    /** USER：用户 ID 列表；ROLE：角色 key 列表（ts_admin…）；SPACE/ALL 忽略 */
    private List<String> targetIds;

    /** SPACE 时为空取 X-Space-Id */
    private Long spaceId;

    @Size(max = 200, message = "跳转路径不超过 200 字")
    private String routePath;
}
