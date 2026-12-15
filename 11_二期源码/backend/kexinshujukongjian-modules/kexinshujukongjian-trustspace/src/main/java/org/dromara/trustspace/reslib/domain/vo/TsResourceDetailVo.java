package org.dromara.trustspace.reslib.domain.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.trustspace.phase1.dto.P1ResourceFieldDTO;

import java.io.Serial;
import java.util.List;

/**
 * 数据资源详情（P09）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TsResourceDetailVo extends TsResourceCardVo {

    @Serial
    private static final long serialVersionUID = 1L;

    private String providerName;
    /** 掩码后的联系方式 */
    private String providerContactMasked;
    private String sampleJson;
    private List<P1ResourceFieldDTO> fields;
    /** 关联产品（同主体在架产品，按交易额倒序，≤6） */
    private List<TsProductCardVo> relatedProducts;
}
