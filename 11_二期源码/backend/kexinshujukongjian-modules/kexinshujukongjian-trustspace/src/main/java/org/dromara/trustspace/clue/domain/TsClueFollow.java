package org.dromara.trustspace.clue.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 线索跟进记录 ts_clue_follow
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_clue_follow")
public class TsClueFollow implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long followId;
    private Long clueId;
    private String followType;
    private String content;
    private Date nextFollowTime;
    private Long followUserId;
    private String followUserName;
    private Date followTime;
}
