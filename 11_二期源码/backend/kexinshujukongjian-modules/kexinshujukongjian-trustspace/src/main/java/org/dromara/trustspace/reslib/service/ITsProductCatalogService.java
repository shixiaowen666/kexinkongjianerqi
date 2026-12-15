package org.dromara.trustspace.reslib.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.reslib.domain.bo.TsProductQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsProductCardVo;
import org.dromara.trustspace.reslib.domain.vo.TsProductDetailVo;

import java.util.List;

/**
 * 数据产品目录（P10/P11）
 * <p>
 * 版本：v2.1.0  创建：AI研发  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-7：移除 preset；目录只展示在架 ON
 *
 * @author 蚂蚁
 */
public interface ITsProductCatalogService {

    TableDataInfo<TsProductCardVo> page(TsProductQueryBo bo, PageQuery pageQuery);

    TsProductDetailVo detail(Long productId);

    /** 按 ID 批量取卡片（方案关联 / 门户推荐复用） */
    List<TsProductCardVo> cardsByIds(List<Long> productIds);

    /** 维护热度标签（HOT/ACTIVE/NEW/null） */
    void setHeatTag(Long productId, String heatTag);
}
