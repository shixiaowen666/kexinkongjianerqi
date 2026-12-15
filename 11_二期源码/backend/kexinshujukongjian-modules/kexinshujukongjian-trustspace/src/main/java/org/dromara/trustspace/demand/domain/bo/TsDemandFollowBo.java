package org.dromara.trustspace.demand.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.xss.Xss;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 需求跟进入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandFollowBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "需求 ID 不能为空")
    private Long demandId;

    /** PHONE / VISIT / WECHAT / EMAIL / MEETING / CONSULT */
    @NotBlank(message = "跟进方式不能为空")
    private String followType;

    @Xss(message = "跟进内容不能包含脚本字符")
    @NotBlank(message = "跟进内容不能为空")
    @Size(max = 1000, message = "跟进内容不超过 1000 字")
    private String content;

    private Date nextTime;
}
