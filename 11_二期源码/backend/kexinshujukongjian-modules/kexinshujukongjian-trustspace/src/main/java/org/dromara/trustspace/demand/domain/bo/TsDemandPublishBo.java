package org.dromara.trustspace.demand.domain.bo;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;

/**
 * 发布到需求超市入参（写 ts_demand_shelf 待审核）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandPublishBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "需求 ID 不能为空")
    private Long demandId;
    /** 发布到的子空间；为空取需求归属空间或 X-Space-Id */
    private Long spaceId;
    private LocalDate validUntil;
    @Size(max = 300, message = "上架说明不超过 300 字")
    private String shelfDesc;
    private Integer sortNo;
}
