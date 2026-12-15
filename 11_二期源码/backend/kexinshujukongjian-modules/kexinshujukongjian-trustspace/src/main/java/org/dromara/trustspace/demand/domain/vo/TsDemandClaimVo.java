package org.dromara.trustspace.demand.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.demand.domain.TsDemandClaim;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 需求认领记录视图
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsDemandClaim.class)
public class TsDemandClaimVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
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
