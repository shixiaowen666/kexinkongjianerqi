package org.dromara.trustspace.project.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 风险标记 / 解除入参（flag=true 标记须填说明）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectRiskBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "项目 ID 不能为空")
    private Long projectId;

    @NotNull(message = "风险标记不能为空")
    private Boolean flag;

    @Size(max = 500, message = "风险说明不超过 500 字")
    private String riskDesc;
}
