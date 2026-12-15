package org.dromara.trustspace.space.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 子空间创建申请查询条件
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsSpaceApplyQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private String keyword;
    private List<String> industryCodes;
    private List<String> applyStatusList;
    private Date applyTimeFrom;
    private Date applyTimeTo;
    /** 仅本人提交 */
    private Boolean mineOnly;
}
