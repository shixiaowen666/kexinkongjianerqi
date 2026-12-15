package org.dromara.trustspace.demand.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 需求认领记录 ts_demand_claim
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_demand_claim")
public class TsDemandClaim implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long claimId;
    private Long demandId;
    private Long claimDeptId;
    private String claimDeptName;
    private Long claimUserId;
    private String claimUserName;
    private Date claimTime;
    private Date releaseTime;
    private String releaseReason;
}
