package org.dromara.trustspace.demand.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 需求匹配执行日志 ts_match_log（结果快照）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_match_log")
public class TsMatchLog implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long logId;
    private Long demandId;
    /** AUTO 规则匹配 */
    private String matchType;
    /** [{objType,objId,objName,score,reasons[],source}] */
    private String resultJson;
    private Integer resultCount;
    private Long matchUserId;
    private Date matchTime;
}
