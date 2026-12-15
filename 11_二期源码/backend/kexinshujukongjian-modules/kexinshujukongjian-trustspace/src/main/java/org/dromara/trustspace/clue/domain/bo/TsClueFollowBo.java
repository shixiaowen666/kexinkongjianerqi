package org.dromara.trustspace.clue.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 线索跟进入参
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsClueFollowBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "线索 ID 不能为空")
    private Long clueId;

    /** 跟进方式：字典 ts_follow_type（PHONE / VISIT / WECHAT / EMAIL / MEETING） */
    @NotBlank(message = "跟进方式不能为空")
    @Size(max = 20, message = "跟进方式不合法")
    private String followType;

    @NotBlank(message = "跟进内容不能为空")
    @Size(max = 1000, message = "跟进内容不超过 1000 字")
    private String content;

    private Date nextFollowTime;

    /** 跟进后调整等级（可选 A / B / C） */
    private String clueLevel;
}
