package org.dromara.trustspace.reslib.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 方案关联一期产品 / 资源 ts_solution_rel
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_solution_rel")
public class TsSolutionRel implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long relId;
    private Long solutionId;
    /** PRODUCT / RESOURCE */
    private String relType;
    private Long objId;
    private String objName;
    private Integer sortNo;
}
