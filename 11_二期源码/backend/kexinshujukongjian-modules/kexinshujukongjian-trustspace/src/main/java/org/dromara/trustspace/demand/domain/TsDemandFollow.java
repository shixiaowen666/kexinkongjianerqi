package org.dromara.trustspace.demand.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 需求跟进记录 ts_demand_follow
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_demand_follow")
public class TsDemandFollow implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long followId;
    private Long demandId;
    /** PHONE / VISIT / WECHAT / EMAIL / MEETING / CONSULT / SYSTEM */
    private String followType;
    private String content;
    private Date nextTime;
    private Long followUserId;
    private String followUserName;
    private Date followTime;
    private Date createTime;
}
