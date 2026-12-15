package org.dromara.trustspace.clue.domain.bo;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 线索转商机入参（商机必填项在此补齐，其余字段从线索带入）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsClueConvertBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "线索 ID 不能为空")
    private Long clueId;

    /** 商机名称：为空则沿用线索名称 */
    @Size(max = 60, message = "商机名称不超过 60 字")
    private String opportunityName;

    @NotNull(message = "预计金额不能为空")
    @DecimalMin(value = "0.01", message = "预计金额须大于 0")
    private BigDecimal expectedAmount;

    @NotNull(message = "预计签约日期不能为空")
    private Date expectedSignDate;

    @Size(max = 200, message = "竞争对手不超过 200 字")
    private String competitors;

    @Size(max = 30, message = "决策人不超过 30 字")
    private String decisionMaker;

    @Size(max = 30, message = "决策人职务不超过 30 字")
    private String decisionTitle;

    /** 关联产品 ID（≤10） */
    @Size(max = 10, message = "关联产品不超过 10 个")
    private List<Long> productIds;

    /** 协同人（≤5） */
    @Size(max = 5, message = "协同人不超过 5 人")
    private List<Long> memberUserIds;
}
