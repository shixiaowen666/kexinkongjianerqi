package org.dromara.trustspace.portal.domain.bo;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 门户入驻申请入参（4 步：基本信息 → 资质上传 → 身份选择 → 提交）；字段与 ts_partner_apply 一致
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalJoinBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 门户路径段（fin/cul/...）或空间 ID 二选一 */
    private String slug;
    private Long spaceId;

    // ---- 第 1 步 基本信息
    @NotBlank(message = "主体名称不能为空")
    @Size(max = 100, message = "主体名称最长 100 字")
    private String subjectName;
    @NotBlank(message = "统一社会信用代码不能为空")
    @Pattern(regexp = "^[0-9A-HJ-NPQRTUWXY]{18}$", message = "统一社会信用代码格式不正确")
    private String creditCode;
    /** DATA_SERVICE / DATA_TRADER / THIRD_PARTY / EXPERT */
    @NotBlank(message = "主体类型不能为空")
    private String subjectType;
    @NotBlank(message = "法定代表人不能为空")
    @Size(max = 20, message = "法定代表人最长 20 字")
    private String legalPerson;
    @DecimalMin(value = "0", message = "注册资本不能为负数")
    private BigDecimal registerCapital;
    private Date establishDate;
    @Size(max = 200, message = "注册地址最长 200 字")
    private String registerAddress;
    @Size(max = 1000, message = "经营范围最长 1000 字")
    private String businessScope;
    @NotBlank(message = "联系人不能为空")
    @Size(max = 30, message = "联系人最长 30 字")
    private String contactName;
    @NotBlank(message = "联系电话不能为空")
    @Pattern(regexp = "^1[3-9]\\d{9}$", message = "联系电话格式不正确")
    private String contactPhone;
    @NotBlank(message = "联系邮箱不能为空")
    @Email(message = "联系邮箱格式不正确")
    @Size(max = 60, message = "联系邮箱最长 60 字")
    private String contactEmail;

    // ---- 第 2 步 资质上传（营业执照 / 资质证书 ossId）
    private List<Long> licenseOssIds;
    private List<Long> certOssIds;

    // ---- 第 3 步 身份选择
    /** SELLER / SERVICE_PROVIDER / BUYER */
    @NotBlank(message = "请选择申请身份")
    private String applyRole;
    /** 所属行业（最多 3 个） */
    @NotEmpty(message = "请选择所属行业")
    @Size(max = 3, message = "所属行业最多选择 3 个")
    private List<String> industryCodes;
    @Size(max = 1000, message = "能力描述最长 1000 字")
    private String capabilityDesc;
    @Size(max = 500, message = "入驻说明最长 500 字")
    private String joinDesc;
}
