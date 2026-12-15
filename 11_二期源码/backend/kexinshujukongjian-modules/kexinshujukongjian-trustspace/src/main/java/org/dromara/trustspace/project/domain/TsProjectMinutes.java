package org.dromara.trustspace.project.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 项目沟通纪要 ts_project_minutes
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_project_minutes")
public class TsProjectMinutes implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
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
