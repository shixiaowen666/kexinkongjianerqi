package org.dromara.trustspace.shelf.domain.bo;

import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/**
 * 审批入参（单条 / 批量）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsShelfAuditBo {
    private Long applyId;
    @Size(max = 200, message = "单次最多 200 条")
    private List<Long> applyIds;
    @Size(max = 500, message = "审批意见 ≤500 字")
    private String remark;
}
