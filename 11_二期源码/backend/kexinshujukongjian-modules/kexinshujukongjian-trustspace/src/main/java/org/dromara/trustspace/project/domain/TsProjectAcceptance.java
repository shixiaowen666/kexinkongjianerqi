package org.dromara.trustspace.project.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 项目验收 / 结项记录 ts_project_acceptance（ACCEPT / CLOSE；result PASS / REJECT）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_project_acceptance")
public class TsProjectAcceptance implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long acceptanceId;
    private Long projectId;
    private String acceptanceType;
    private Long initiateUserId;
    private Date initiateTime;
    private String result;
    private String opinion;
    private Long confirmUserId;
    private Date confirmTime;
}
