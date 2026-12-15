package org.dromara.trustspace.stat.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.math.BigDecimal;

/**
 * 经营目标值 ts_stat_target（空间 × 周期类型 × 周期值 × 指标 唯一；space_id=0 为全部空间）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_stat_target")
public class TsStatTarget extends BaseEntity {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId(type = IdType.ASSIGN_ID)
    private Long targetId;
    private Long spaceId;
    /** MONTH / QUARTER / YEAR */
    private String periodType;
    /** YYYY-MM / YYYY-Qn / YYYY */
    private String periodValue;
    /** order_count / order_amount / active_users / new_demands / new_partners / new_solutions / visit_count */
    private String metric;
    private BigDecimal targetValue;
    private String remark;
}
