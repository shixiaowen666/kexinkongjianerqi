package org.dromara.trustspace.space.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.portal.domain.TsPortalConsult;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 运营中心「咨询 / 订购意向」行（联系人姓名 / 手机号脱敏）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPortalConsult.class)
public class TsSpaceConsultVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long consultId;
    private Long spaceId;
    /** PRODUCT / DEMAND / RESOURCE / PARTNER */
    private String objType;
    private Long objId;
    private String objName;
    /** CONSULT / ORDER（字典 ts_consult_type） */
    private String consultType;
    private Long consultUserId;
    /** 脱敏姓名 */
    private String consultName;
    /** 脱敏手机号 */
    private String consultPhone;
    private String content;
    private String replyContent;
    private Date replyTime;
    /** PENDING / REPLIED / CLOSED（字典 ts_consult_status） */
    private String status;
    private Date createTime;
}
