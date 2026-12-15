package org.dromara.trustspace.shelf.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 上下架申请 ts_shelf_apply（架构师预置实体，W1 直接复用并扩展 Service）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_shelf_apply")
public class TsShelfApply extends BaseEntity {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long applyId;
    private String applyNo;
    private Long spaceId;
    /** RESOURCE / PRODUCT */
    private String objType;
    private Long objId;
    private String objCode;
    private String objName;
    private String objCategory;
    private String sourceDept;
    private Long subjectId;
    private String subjectName;
    private String productVersion;
    /** ON 上架 / OFF 下架 */
    private String applyType;
    private String shelfDesc;
    private Long applicantId;
    private String applicantName;
    private String applicantPhone;
    /** PENDING / APPROVED / REJECTED */
    private String auditStatus;
    private Long auditUserId;
    private String auditUserName;
    private Date auditTime;
    private String auditRemark;
    private Date applyTime;
    @TableLogic
    private String delFlag;
}
