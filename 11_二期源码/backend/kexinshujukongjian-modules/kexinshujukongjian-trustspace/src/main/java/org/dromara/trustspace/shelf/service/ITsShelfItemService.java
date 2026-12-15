package org.dromara.trustspace.shelf.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.shelf.domain.bo.TsShelfCandidateQueryBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfItemQueryBo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfCandidateVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfItemDetailVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfItemVo;

import java.util.List;

/**
 * 在架对象服务（P07 上架管理：在架列表 / 详情 / 下架 / 导出 / 候选检索）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsShelfItemService {

    /** 分页（排序白名单：shelfTime / objName / shelfStatus；默认 shelfTime 倒序） */
    TableDataInfo<TsShelfItemVo> page(TsShelfItemQueryBo bo, PageQuery pageQuery);

    /** 导出即当前视图（上限 5000） */
    List<TsShelfItemVo> listForExport(TsShelfItemQueryBo bo);

    /** 在架详情（含一期对象快照、最近申请与流转） */
    TsShelfItemDetailVo getById(Long itemId);

    /** 发起下架申请（管理员直接生效：PRD 下架需审批，此处统一走申请流），返回申请 ID */
    Long off(Long itemId, String reason);

    /** 候选对象检索（经一期 Gateway，叠加本空间在架状态） */
    TableDataInfo<TsShelfCandidateVo> candidates(ShelfObjTypeEnum type, TsShelfCandidateQueryBo bo, PageQuery pageQuery);
}
