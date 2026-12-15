package org.dromara.trustspace.message.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 消息已读状态（按人）ts_message_read；发布时为每个目标用户预生成一条 read_flag=0
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_message_read")
public class TsMessageRead implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long id;
    private Long messageId;
    private Long userId;
    private String readFlag;
    private Date readTime;
}
