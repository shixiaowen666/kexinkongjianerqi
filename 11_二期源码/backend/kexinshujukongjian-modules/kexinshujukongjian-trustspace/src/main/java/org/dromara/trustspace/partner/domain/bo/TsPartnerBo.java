package org.dromara.trustspace.partner.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.partner.domain.TsPartner;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 伙伴档案编辑入参（只允许改可维护字段：展示名 / 能力标签 / 客户经理 / 联系方式 / 简介 / 城市 / 备注）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsPartner.class, reverseConvertGenerate = false)
public class TsPartnerBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @NotNull(message = "伙伴 ID 不能为空")
    private Long partnerId;

    @Xss(message = "展示名称不能包含脚本字符")
    @Size(max = 100, message = "展示名称不超过 100 字")
    private String displayName;

    /** 最多 10 个，逗号分隔 */
    @Size(max = 500, message = "能力标签过长")
    private String capabilityTags;

    private Long managerUserId;
    private String managerName;

    @Size(max = 20, message = "法定代表人不超过 20 字")
    private String legalPerson;
    @Size(max = 30, message = "联系人不超过 30 字")
    private String contactName;
    @Pattern(regexp = "^$|^1\\d{10}$", message = "联系电话须为 11 位手机号")
    private String contactPhone;
    @Email(message = "联系邮箱格式不正确")
    @Size(max = 60, message = "联系邮箱不超过 60 字")
    private String contactEmail;
    @Size(max = 200, message = "注册地址不超过 200 字")
    private String registerAddress;
    @Size(max = 30, message = "城市不超过 30 字")
    private String regionCity;
    private BigDecimal registerCapital;
    private Date establishDate;
    @Size(max = 1000, message = "经营范围不超过 1000 字")
    private String businessScope;
    @Size(max = 1000, message = "能力描述不超过 1000 字")
    private String capabilityDesc;
    @Size(max = 1000, message = "简介不超过 1000 字")
    private String intro;
    private Long logoOssId;
    @Size(max = 500, message = "备注不超过 500 字")
    private String remark;
}
