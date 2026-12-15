package org.dromara.trustspace.demand.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.demand.domain.TsDemandFollow;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 需求跟进记录视图
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsDemandFollow.class)
public class TsDemandFollowVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long followId;
    private Long demandId;
    private String followType;
    private String followTypeName;
    private String content;
    private Date nextTime;
    private Long followUserId;
    private String followUserName;
    private Date followTime;
}
