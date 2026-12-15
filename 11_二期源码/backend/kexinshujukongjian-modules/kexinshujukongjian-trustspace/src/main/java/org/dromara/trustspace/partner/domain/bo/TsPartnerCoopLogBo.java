package org.dromara.trustspace.partner.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.*;
import lombok.Data;
import org.dromara.trustspace.partner.domain.TsPartnerCoopLog;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 录入评级 / 贡献 入参（P18 伙伴管理）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartnerCoopLog.class, reverseConvertGenerate = false)
public class TsPartnerCoopLogBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 由路径变量 /{partnerId} 注入，服务层校验 */
    private Long partnerId;

    /** RATING 评级 / CONTRIBUTION 贡献 */
    @NotBlank(message = "记录类型不能为空")
    private String logType;

    @NotBlank(message = "标题不能为空")
    @Size(max = 200, message = "标题不超过 200 字")
    private String title;

    @DecimalMin(value = "0", message = "评分范围 0–5")
    @DecimalMax(value = "5", message = "评分范围 0–5")
    private BigDecimal score;

    @DecimalMin(value = "0", message = "金额不能为负")
    private BigDecimal amount;

    @Size(max = 20, message = "结果不超过 20 字")
    private String result;

    @Size(max = 1000, message = "内容不超过 1000 字")
    private String content;
}
