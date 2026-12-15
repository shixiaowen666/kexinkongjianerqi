package org.dromara.trustspace.partner.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.trustspace.partner.domain.TsPartnerQualification;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 资质证书入参（随入驻申请一并提交；审核通过后回填 partner_id）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartnerQualification.class, reverseConvertGenerate = false)
public class TsPartnerQualificationBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long qualId;
    /** LICENSE 营业执照 / CERT 资质证明 / OTHER */
    @NotBlank(message = "资质类型不能为空")
    private String qualType;
    @NotBlank(message = "资质名称不能为空")
    @Size(max = 100, message = "资质名称不超过 100 字")
    private String qualName;
    @Size(max = 60, message = "证书编号不超过 60 字")
    private String certNo;
    @Size(max = 100, message = "发证机构不超过 100 字")
    private String issuer;
    private Date validFrom;
    private Date validUntil;
    private Long ossId;
}
