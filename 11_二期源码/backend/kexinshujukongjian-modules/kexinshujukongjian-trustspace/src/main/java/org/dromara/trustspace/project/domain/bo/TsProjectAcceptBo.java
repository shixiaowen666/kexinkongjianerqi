package org.dromara.trustspace.project.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 验收 / 结项 发起与确认入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsProjectAcceptBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "项目 ID 不能为空")
    private Long projectId;

    /** 确认用：PASS / REJECT */
    private String result;

    /** 发起说明 / 确认意见（REJECT 必填） */
    @Size(max = 500, message = "意见不超过 500 字")
    private String opinion;

    /** 发起时附带的验收单 / 结项报告 ossId（可空） */
    private List<Long> ossIds;
}
