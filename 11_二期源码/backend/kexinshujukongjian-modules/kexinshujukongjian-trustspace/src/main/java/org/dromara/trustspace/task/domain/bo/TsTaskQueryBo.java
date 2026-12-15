package org.dromara.trustspace.task.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 任务查询条件
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsTaskQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 标题 / 编号 / 关联对象 */
    private String keyword;
    private Long spaceId;
    private List<String> taskTypes;
    private List<String> taskStatusList;
    private List<String> priorities;
    private Long partnerId;
    private Long receiverId;
    /** 仅逾期 */
    private Boolean overdueOnly;
    private Date deadlineFrom;
    private Date deadlineTo;
    /** 仅我分派的 */
    private Boolean mineOnly;
}
