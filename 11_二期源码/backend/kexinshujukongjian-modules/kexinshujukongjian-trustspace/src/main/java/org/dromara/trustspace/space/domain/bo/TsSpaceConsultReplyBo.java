package org.dromara.trustspace.space.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 运营回复咨询 / 订购意向（只写 ts_portal_consult.reply_content / reply_time / status）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsSpaceConsultReplyBo {
    @NotBlank(message = "回复内容不能为空")
    @Size(max = 1000, message = "回复内容 ≤1000 字")
    private String replyContent;
}
