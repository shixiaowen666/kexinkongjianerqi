package org.dromara.trustspace.reslib.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 方案引用到需求 ts_solution_ref
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_solution_ref")
public class TsSolutionRef implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long refId;
    private Long solutionId;
    private Long demandId;
    private Long refUserId;
    private Date refTime;
}
