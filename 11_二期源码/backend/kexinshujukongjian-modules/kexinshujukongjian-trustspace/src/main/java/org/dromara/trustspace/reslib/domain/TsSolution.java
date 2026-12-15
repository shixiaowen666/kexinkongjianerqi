package org.dromara.trustspace.reslib.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 场景解决方案 ts_solution
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_solution")
public class TsSolution extends BaseEntity {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long solutionId;
    private String solutionNo;
    private Long spaceId;
    private String solutionName;
    private String industryCode;
    private String sceneSummary;
    private String approach;
    private Long archOssId;
    private String caseDesc;
    /** DRAFT / PUBLISHED / OFFLINE */
    private String publishStatus;
    private Date publishTime;
    private Long ownerUserId;
    private String ownerName;
    private Long ownerDeptId;
    @TableLogic
    private String delFlag;
}
