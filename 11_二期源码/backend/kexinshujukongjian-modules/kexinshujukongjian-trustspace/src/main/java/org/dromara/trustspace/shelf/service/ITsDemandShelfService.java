package org.dromara.trustspace.shelf.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.shelf.domain.bo.TsDemandShelfAuditBo;
import org.dromara.trustspace.shelf.domain.bo.TsDemandShelfQueryBo;
import org.dromara.trustspace.shelf.domain.vo.TsDemandShelfVo;

/**
 * 需求超市上架审核（W1 只做审核侧；发布侧由 W4 写入 ts_demand_shelf PENDING/AUDITING）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsDemandShelfService {

    /** 审核队列分页（关联需求摘要；默认待审核优先 + 创建时间倒序） */
    TableDataInfo<TsDemandShelfVo> page(TsDemandShelfQueryBo bo, PageQuery pageQuery);

    TsDemandShelfVo getById(Long shelfId);

    /** 审核通过：audit=APPROVED，shelf=ON，publish_time=now，办结待办 */
    void approve(TsDemandShelfAuditBo bo);

    /** 驳回（意见必填）：audit=REJECTED，shelf=OFF，办结待办 */
    void reject(TsDemandShelfAuditBo bo);

    /** 下架在架需求：shelf=OFF，off_time=now */
    void offline(Long shelfId, String reason);
}
