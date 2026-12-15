package org.dromara.trustspace.space.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户 Banner ts_space_portal_banner
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_space_portal_banner")
public class TsSpacePortalBanner implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    @TableId
    private Long bannerId;
    private Long spaceId;
    private Long ossId;
    private String title;
    private String linkUrl;
    private Integer sortNo;
    private Long createBy;
    private Date createTime;
}
