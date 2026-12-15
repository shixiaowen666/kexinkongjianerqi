package org.dromara.trustspace.common.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 敏感信息查看留痕 ts_sensitive_view_log
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_sensitive_view_log")
public class TsSensitiveViewLog implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long logId;
    private String action;
    private String objType;
    private Long objId;
    private String fieldName;
    private Long spaceId;
    private Long userId;
    private String userName;
    private String viewIp;
    private Date viewTime;
    private String remark;
}
