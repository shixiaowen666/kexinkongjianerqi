package org.dromara.trustspace.project.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.project.domain.TsProjectAcceptance;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * TsProjectAcceptance 视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsProjectAcceptance.class)
public class TsProjectAcceptanceVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long acceptanceId;
    private Long projectId;
    private String acceptanceType;
    private Long initiateUserId;
    private String initiateUserName;
    private Date initiateTime;
    private String result;
    private String opinion;
    private Long confirmUserId;
    private String confirmUserName;
    private Date confirmTime;
}
