package org.dromara.trustspace.shelf.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 需求上架审核入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandShelfAuditBo {
    @NotNull(message = "请选择需求上架记录")
    private Long shelfId;
    @Size(max = 500, message = "审核意见 ≤500 字")
    private String remark;
}
