package org.dromara.trustspace.demand.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.demand.domain.TsMatchLog;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 需求匹配日志视图（含解析后的结果列表）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsMatchLog.class)
public class TsMatchLogVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long logId;
    private Long demandId;
    private String matchType;
    private Integer resultCount;
    private Long matchUserId;
    private String matchUserName;
    private Date matchTime;
    private List<TsMatchResultVo> results;
}
