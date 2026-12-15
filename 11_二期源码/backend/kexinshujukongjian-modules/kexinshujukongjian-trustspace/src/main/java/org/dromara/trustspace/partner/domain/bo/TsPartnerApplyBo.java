package org.dromara.trustspace.partner.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.partner.domain.TsPartnerApply;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 入驻申请业务对象（P15 客户经理代填：招商 / 伙伴推荐渠道；保存 UNSUBMITTED 或直接提交 PENDING）
 * <p>
 * 校验分组：保存 / 提交均用 EditGroup（表结构主体字段 NOT NULL）；「至少 1 份营业执照」与唯一性校验仅在提交时做
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartnerApply.class, reverseConvertGenerate = false)
public class TsPartnerApplyBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 为空=新建；编辑 UNSUBMITTED / REJECTED 申请时携带 */
    private Long applyId;

    /** 为空取 X-Space-Id */
    private Long spaceId;

    private Long subjectId;

    @Xss(message = "主体名称不能包含脚本字符")
    @NotBlank(message = "主体名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(max = 100, message = "主体名称不超过 100 字", groups = {AddGroup.class, EditGroup.class})
    private String subjectName;

    @NotBlank(message = "统一社会信用代码不能为空", groups = {AddGroup.class, EditGroup.class})
    @Pattern(regexp = "^[0-9A-Z]{18}$", message = "统一社会信用代码须为 18 位大写字母与数字", groups = {AddGroup.class, EditGroup.class})
    private String creditCode;

    /** DATA_SERVICE / DATA_TRADER / THIRD_PARTY / EXPERT */
    @NotBlank(message = "主体类型不能为空", groups = EditGroup.class)
    private String subjectType;

    /** SELLER / SERVICE_PROVIDER / BUYER */
    @NotBlank(message = "申请身份不能为空", groups = EditGroup.class)
    private String applyRole;

    /** 所属行业（最多 3 个） */
    @NotBlank(message = "所属行业不能为空", groups = EditGroup.class)
    @Size(max = 40, message = "所属行业最多 3 个", groups = EditGroup.class)
    private String industryCodes;

    private BigDecimal registerCapital;
    private Date establishDate;

    @NotBlank(message = "法定代表人不能为空", groups = EditGroup.class)
    @Size(max = 20, message = "法定代表人不超过 20 字")
    private String legalPerson;

    @NotBlank(message = "联系人不能为空", groups = EditGroup.class)
    @Size(max = 30, message = "联系人不超过 30 字")
    private String contactName;

    @NotBlank(message = "联系电话不能为空", groups = EditGroup.class)
    @Pattern(regexp = "^1\\d{10}$", message = "联系电话须为 11 位手机号", groups = EditGroup.class)
    private String contactPhone;

    @NotBlank(message = "联系邮箱不能为空", groups = EditGroup.class)
    @Email(message = "联系邮箱格式不正确", groups = EditGroup.class)
    @Size(max = 60, message = "联系邮箱不超过 60 字")
    private String contactEmail;

    @Size(max = 200, message = "注册地址不超过 200 字")
    private String registerAddress;
    @Size(max = 1000, message = "经营范围不超过 1000 字")
    private String businessScope;
    @Size(max = 1000, message = "能力描述不超过 1000 字")
    private String capabilityDesc;

    /** INVEST 招商 / REFERRAL 伙伴推荐（代填只允许这两种） */
    @NotBlank(message = "入驻渠道不能为空", groups = {AddGroup.class, EditGroup.class})
    private String joinChannel;
    /** 推荐伙伴（REFERRAL 必填） */
    private Long recommenderId;
    private String recommenderName;
    @Size(max = 500, message = "入驻说明不超过 500 字")
    private String joinDesc;

    /** 资质证书（提交时至少 1 条营业执照） */
    @Valid
    private List<TsPartnerQualificationBo> qualifications;
    /** 其他附件 ossId */
    private List<Long> attachmentOssIds;
}
