package org.dromara.trustspace.portal.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户咨询 ts_portal_consult（W2 自有表实体；产品 / 需求响应 / 资源 / 伙伴）
 * <p>
 * consult_type 列由 modules/w2_schema.sql 增量添加（CONSULT / ORDER），其余列语义已冻结（W6 读取计数）。
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11  修改：2026-12-12 增加 consultType
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_portal_consult")
public class TsPortalConsult implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long consultId;
    private Long spaceId;
    /** PRODUCT / DEMAND / RESOURCE / PARTNER */
    private String objType;
    private Long objId;
    private String objName;
    private Long consultUserId;
    private String consultName;
    private String consultPhone;
    private String content;
    private String replyContent;
    private Date replyTime;
    /** PENDING / REPLIED */
    private String status;
    /** CONSULT 咨询 / ORDER 订购·申请使用意向 */
    private String consultType;
    private Date createTime;
}
