package org.dromara.trustspace.message.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.message.domain.TsMessage;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 站内消息视图对象（收件箱视角：附当前登录人的已读标记）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsMessage.class)
public class TsMessageVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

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
    private Date createTime;
    /** 当前登录人是否已读 */
    private Boolean readFlag;
    private Date readTime;
    /** 发布视角：触达人数 / 已读人数（仅 publish 列表） */
    private Long targetCount;
    private Long readCount;
}
