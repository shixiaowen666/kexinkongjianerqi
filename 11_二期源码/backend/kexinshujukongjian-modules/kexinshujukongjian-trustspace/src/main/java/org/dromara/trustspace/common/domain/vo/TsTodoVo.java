package org.dromara.trustspace.common.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.common.domain.TsTodo;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 待办 Vo（两端工作台 / 顶栏共用）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsTodo.class)
public class TsTodoVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long todoId;
    private Long spaceId;
    private String endType;
    private String todoType;
    private String title;
    private String bizType;
    private Long bizId;
    private String bizNo;
    private String routePath;
    /** 办理所需权限字符，前端据此决定「去办理」是否可点 */
    private String perms;
    private String priority;
    private String status;
    private Long submitterId;
    private Date createTime;
    private Date doneTime;
}
