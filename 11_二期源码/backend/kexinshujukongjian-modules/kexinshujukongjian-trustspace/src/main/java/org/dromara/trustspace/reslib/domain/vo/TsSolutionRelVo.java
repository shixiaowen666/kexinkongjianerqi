package org.dromara.trustspace.reslib.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 方案关联对象（产品 / 资源）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsSolutionRelVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long objId;
    private String objName;
    private String objCode;
    private Integer sortNo;
    /** 一期当前是否仍在架 */
    private Boolean available;
}
