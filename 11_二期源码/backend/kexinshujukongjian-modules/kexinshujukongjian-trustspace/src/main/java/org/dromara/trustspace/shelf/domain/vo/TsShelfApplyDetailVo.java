package org.dromara.trustspace.shelf.domain.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.trustspace.common.domain.ApproveLogVo;
import org.dromara.trustspace.common.domain.AttachmentVo;

import java.io.Serial;
import java.util.List;

/**
 * 申请详情：申请 + 流转日志 + 一期对象快照
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TsShelfApplyDetailVo extends TsShelfApplyVo {
    @Serial
    private static final long serialVersionUID = 1L;
    private List<ApproveLogVo> logs;
    /** 证明材料（AttachmentService biz=SHELF_APPLY / field=PROOF） */
    private List<AttachmentVo> attachments;
    /** P1ResourceDTO / P1ProductDTO */
    private Object objSnapshot;
    /** 当前登录人可否审批（提交人≠审核人 + 权限） */
    private Boolean canAudit;
    private Boolean canWithdraw;
}
