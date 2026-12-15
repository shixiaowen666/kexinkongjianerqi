package org.dromara.trustspace.stat.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.stat.domain.TsStatTarget;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 经营目标 Vo
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsStatTarget.class)
public class TsStatTargetVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long targetId;
    private Long spaceId;
    private String spaceName;
    private String periodType;
    private String periodValue;
    private String metric;
    private BigDecimal targetValue;
    private String remark;
    private Date updateTime;
}
