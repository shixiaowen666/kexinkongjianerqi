package org.dromara.trustspace.clue.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 线索标记失效入参（原因必填）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsClueInvalidBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "线索 ID 不能为空")
    private Long clueId;

    @NotBlank(message = "失效原因不能为空")
    @Size(max = 500, message = "失效原因不超过 500 字")
    private String invalidReason;
}
