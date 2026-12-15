package org.dromara.trustspace.project.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.project.domain.TsProjectMinutes;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * TsProjectMinutes 视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsProjectMinutes.class)
public class TsProjectMinutesVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long minutesId;
    private Long projectId;
    private String title;
    private String content;
    private String attendees;
    private Date meetingTime;
    private Long recordUserId;
    private String recordUserName;
    private Date createTime;
}
