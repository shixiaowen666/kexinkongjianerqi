package org.dromara.trustspace.portal.domain.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.trustspace.phase1.dto.P1ResourceFieldDTO;

import java.io.Serial;
import java.util.List;

/**
 * 门户资源详情（基本信息 / 字段清单 / 样例 / 相关推荐）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TsPortalResourceDetailVo extends TsPortalTradeItemVo {
    @Serial
    private static final long serialVersionUID = 1L;

    private String categoryL1;
    private String categoryL2;
    private String sourceDept;
    private String businessDesc;
    private String dataScaleDesc;
    private String providerName;
    private String sampleJson;
    private List<P1ResourceFieldDTO> fields;
    private List<TsPortalTradeItemVo> related;
}
