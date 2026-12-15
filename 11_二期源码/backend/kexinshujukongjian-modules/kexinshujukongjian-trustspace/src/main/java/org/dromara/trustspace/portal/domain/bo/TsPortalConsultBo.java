package org.dromara.trustspace.portal.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 门户发起咨询入参（产品 / 需求响应 / 资源 / 伙伴）；未登录需留资（姓名 + 手机号）
 * <p>
 * consultType：CONSULT 咨询（默认，可匿名留资）/ ORDER 订购·申请使用意向（仅 PRODUCT / RESOURCE，须登录；二期不做下单流程）
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11  修改：2026-12-12 增加 consultType
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalConsultBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** PRODUCT / DEMAND / RESOURCE / PARTNER */
    @NotBlank(message = "咨询对象类型不能为空")
    private String objType;
    @NotNull(message = "咨询对象不能为空")
    private Long objId;
    @NotBlank(message = "咨询内容不能为空")
    @Size(min = 5, max = 1000, message = "咨询内容 5–1000 字")
    private String content;
    @Size(max = 60, message = "姓名最长 60 字")
    private String consultName;
    @Size(max = 20, message = "手机号最长 20 位")
    private String consultPhone;
    /** CONSULT（默认）/ ORDER */
    @Size(max = 10, message = "咨询类型非法")
    private String consultType;
}
