package org.dromara.trustspace.demand.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * 需求匹配结果项（PRODUCT / SOLUTION / PARTNER）
 * <p>
 * 评分规则：行业一致 +40、标签命中每个 +15、类型匹配 +20、预算区间 +10、近 90 天成交 +15
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsMatchResultVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    /** PRODUCT / SOLUTION / PARTNER */
    private String objType;
    private Long objId;
    private String objName;
    /** 副标题（主体 / 行业 / 伙伴角色） */
    private String subTitle;
    private Integer score;
    private List<String> reasons = new ArrayList<>();
    /** PHASE1 一期产品 / SPACE 空间方案 / PARTNER 生态伙伴 */
    private String source;
}
