package org.dromara.trustspace.portal.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 访问埋点入参
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * 第 5 轮：objType 新增 COLUMN（列表页进入埋点：trade=2 / demand=3 / merchant=4，与 columns.sort 一致）
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalVisitBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** RESOURCE / PRODUCT / SOLUTION / KNOWLEDGE / PARTNER / DEMAND */
    @NotBlank(message = "对象类型不能为空")
    private String objType;
    @NotNull(message = "对象 ID 不能为空")
    private Long objId;
    /** 对象名（可选；objType=COLUMN 时为栏目名，仅用于日志可读性，ts_visit_log 无对应列不持久化） */
    @Size(max = 50, message = "对象名最长 50 字")
    private String objName;
}
