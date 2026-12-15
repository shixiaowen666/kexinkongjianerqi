package org.dromara.trustspace.reslib.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.reslib.domain.bo.TsResourceQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsResourceCardVo;
import org.dromara.trustspace.reslib.domain.vo.TsResourceDetailVo;

import java.util.List;
import java.util.Map;

/**
 * 数据资源目录（P08/P09）：当前空间在架 ON 的一期资源经 Gateway + 二期访问量叠加
 * <p>
 * 版本：v2.1.0  创建：AI研发  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-7：移除 apply / applyPage / preset
 *
 * @author 蚂蚁
 */
public interface ITsResourceCatalogService {

    TableDataInfo<TsResourceCardVo> page(TsResourceQueryBo bo, PageQuery pageQuery);

    /** 资源分类树 [{label, children:[{label}]}] */
    List<Map<String, Object>> categoryTree();

    /** 详情（含字段 / 关联产品 / 申请记录），并埋访问点 */
    TsResourceDetailVo detail(Long resourceId);
}
