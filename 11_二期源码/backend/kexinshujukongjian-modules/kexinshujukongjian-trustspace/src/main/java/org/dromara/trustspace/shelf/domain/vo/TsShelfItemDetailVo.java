package org.dromara.trustspace.shelf.domain.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.trustspace.common.domain.ApproveLogVo;

import java.io.Serial;
import java.util.List;

/**
 * 在架详情：在架记录 + 最近一次申请 + 流转日志 + 一期对象快照
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TsShelfItemDetailVo extends TsShelfItemVo {
    @Serial
    private static final long serialVersionUID = 1L;
    /** 最近一次申请 */
    private TsShelfApplyVo lastApply;
    /** 最近一次申请的流转日志 */
    private List<ApproveLogVo> logs;
    /** P1ResourceDTO / P1ProductDTO */
    private Object objSnapshot;
    /** 是否可发起下架（在架 + 有权限） */
    private Boolean canOff;
}
