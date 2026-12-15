package org.dromara.trustspace.space.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 子空间门户配置 ts_space_portal_config（审批通过时自动创建；W1 负责完整配置页）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_space_portal_config")
public class TsSpacePortalConfig extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long configId;
    private Long spaceId;
    private String portalTitle;
    private Long logoOssId;
    private String themeColor;
    private String slogan;
    private String intro;
    private String columnsJson;
    private Date publishTime;
}
