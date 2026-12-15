package org.dromara.trustspace.space.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户推荐伙伴 ts_space_portal_recommend
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_space_portal_recommend")
public class TsSpacePortalRecommend implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    @TableId
    private Long recommendId;
    private Long spaceId;
    private Long partnerId;
    private Integer sortNo;
    private Long createBy;
    private Date createTime;
}
