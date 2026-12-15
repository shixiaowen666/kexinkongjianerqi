package org.dromara.trustspace.partner.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.partner.domain.TsPartnerQualification;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 伙伴资质证书视图对象（含 OSS 文件名 / 预览地址）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartnerQualification.class)
public class TsPartnerQualificationVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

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
    private Date createTime;
    /** 文件名 / 访问地址（由 sys_oss 补齐） */
    private String fileName;
    private String url;
}
