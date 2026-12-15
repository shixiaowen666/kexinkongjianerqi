package org.dromara.trustspace.common.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 统一待办 ts_todo
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_todo")
public class TsTodo extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long todoId;
    private Long spaceId;
    private String endType;
    private String todoType;
    private String title;
    private String bizType;
    private Long bizId;
    private String bizNo;
    private String routePath;
    private String perms;
    private String assigneeType;
    private String assigneeId;
    private Long submitterId;
    private String priority;
    private String status;
    private Long doneBy;
    private Date doneTime;
}
