package org.dromara.trustspace.demand.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 需求动作入参（认领 / 释放 / 关闭）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandActionBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "需求 ID 不能为空")
    private Long demandId;

    /** 释放原因 / 关闭原因（关闭时必填） */
    @Size(max = 500, message = "原因不超过 500 字")
    private String reason;
}
