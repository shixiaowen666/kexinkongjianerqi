package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 空间介绍页（intro / positioning / main_sources + 运营主体 + 联系人（脱敏）+ 统计 + 核心优势）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11  修改：2026-12-12 增加 contactName / contactPhone（MaskUtils 脱敏）
 *
 * @author 蚂蚁
 */
@Data
public class TsPortalAboutVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private TsPortalSpaceVo config;
    private List<String> mainSourceList;
    private List<String> industryTagList;
    private List<TsPortalHomeVo.AdvantageVo> advantages;
    private List<TsPortalPartnerVo> strategicPartners;
    /** 空间负责人（MaskUtils.name 脱敏，如 赵*） */
    private String contactName;
    /** 联系电话（MaskUtils.phone 脱敏，如 138****1003） */
    private String contactPhone;
}
