package org.dromara.trustspace.space.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 子空间列表查询条件
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsSpaceQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 关键字：空间名称 / 编码（右模糊，≤50 字） */
    private String keyword;
    /** 行业多选 */
    private List<String> industryCodes;
    /** 状态多选 */
    private List<String> statusList;
    private String approveStatus;
    private Date createTimeFrom;
    private Date createTimeTo;
    /** 仅本人创建或负责 */
    private Boolean mineOnly;
}
