package org.dromara.trustspace.partner.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 伙伴资质证书 ts_partner_qualification（申请阶段挂 apply_id，审核通过后回填 partner_id）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_partner_qualification")
public class TsPartnerQualification implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long qualId;
    private Long applyId;
    private Long partnerId;
    private String qualType;
    private String qualName;
    private String certNo;
    private String issuer;
    private Date validFrom;
    private Date validUntil;
    private Long ossId;
    private String status;
    private Long createBy;
    private Date createTime;
    private Long updateBy;
    private Date updateTime;
}
