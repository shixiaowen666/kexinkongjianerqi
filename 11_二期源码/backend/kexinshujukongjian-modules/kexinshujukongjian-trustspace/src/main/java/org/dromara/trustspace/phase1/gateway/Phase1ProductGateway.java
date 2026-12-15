package org.dromara.trustspace.phase1.gateway;

import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ProductDTO;

import java.util.List;
import java.util.Map;

/**
 * 一期能力适配层 · 数据产品
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface Phase1ProductGateway {

    /** 分页检索一期已上架产品（名称 / 编码 右模糊） */
    P1Page<P1ProductDTO> page(P1PageQuery query);

    P1ProductDTO getById(Long productId);

    Map<Long, P1ProductDTO> mapByIds(List<Long> productIds);

    /** 按主体取产品（数商主页 / 伙伴上架产品数） */
    List<P1ProductDTO> listBySubject(Long subjectId);
}
