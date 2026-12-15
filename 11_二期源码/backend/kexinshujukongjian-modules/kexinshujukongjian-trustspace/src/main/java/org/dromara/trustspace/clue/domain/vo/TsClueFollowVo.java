package org.dromara.trustspace.clue.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.clue.domain.TsClueFollow;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 线索跟进记录视图对象
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsClueFollow.class)
public class TsClueFollowVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long followId;
    private Long clueId;
    private String followType;
    private String content;
    private Date nextFollowTime;
    private Long followUserId;
    private String followUserName;
    private Date followTime;
}
