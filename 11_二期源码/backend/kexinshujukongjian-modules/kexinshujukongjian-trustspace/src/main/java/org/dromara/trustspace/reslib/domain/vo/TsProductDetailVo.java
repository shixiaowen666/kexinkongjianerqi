package org.dromara.trustspace.reslib.domain.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;

import java.io.Serial;
import java.util.List;

/**
 * 数据产品详情（P11）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TsProductDetailVo extends TsProductCardVo {

    @Serial
    private static final long serialVersionUID = 1L;

    private String specDesc;
    private String dataScope;
    private String apiDoc;
    private String sampleJson;
    /** 一期 JSON 原文，前端解析：[{title,desc}] */
    private String scenesJson;
    /** 一期 JSON 原文，前端解析：[{customer,summary,landedAt}] */
    private String casesJson;
    /** 同主体其他在架产品（≤6，按交易额倒序） */
    private List<TsProductCardVo> relatedProducts;
}
