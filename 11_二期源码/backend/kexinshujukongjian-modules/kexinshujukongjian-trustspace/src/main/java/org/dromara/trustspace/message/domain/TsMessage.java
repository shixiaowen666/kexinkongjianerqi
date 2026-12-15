package org.dromara.trustspace.message.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 站内消息 ts_message（目标：USER 指定用户 / ROLE 角色 / SPACE 全空间 / ALL 全员）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_message")
public class TsMessage implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long messageId;
    private Long spaceId;
    private String msgType;
    private String title;
    private String content;
    private Long senderId;
    private String senderName;
    private String bizType;
    private Long bizId;
    private String routePath;
    private String targetType;
    private String targetIds;
    private Date sendTime;
    @TableLogic
    private String delFlag;
    private Long createBy;
    private Date createTime;
}
