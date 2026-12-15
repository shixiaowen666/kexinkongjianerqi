package org.dromara.trustspace.project.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 项目交付物 / 结项附件 ts_project_deliverable（DELIVERABLE / ACCEPTANCE / CLOSE；同 title 多条即版本）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_project_deliverable")
public class TsProjectDeliverable implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long deliverableId;
    private Long projectId;
    private String deliverableType;
    private String title;
    private Long ossId;
    private String description;
    private Long uploadUserId;
    private Date uploadTime;
}
